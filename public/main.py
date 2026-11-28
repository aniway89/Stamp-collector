import json
import time
from pathlib import Path
from urllib.parse import urlparse

import requests

# --- Configuration ---
PUBLIC_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = PUBLIC_DIR.parent

INPUT_JSON = PROJECT_ROOT / "src" / "data" / "cities.json"
OUTPUT_JSON = INPUT_JSON
STAMP_DIR = PUBLIC_DIR / "stamps"

IMAGE_WIDTH = 600
DELAY_SECONDS = 1.2  

HEADERS = {
    "User-Agent": "StampCollectorApp/1.0 (https://localhost; dev@stampcollector.local)"
}


def get_with_retry(session: requests.Session, url: str, params=None, stream=False, retries=4):
    """GET request with automatic backoff on HTTP 429."""
    for attempt in range(1, retries + 1):
        resp = session.get(url, params=params, timeout=20, stream=stream)
        if resp.status_code == 429:
            wait = int(resp.headers.get("Retry-After", 5 * attempt))
            print(f"   Rate limited (429). Waiting {wait}s...")
            time.sleep(wait)
            continue
        return resp
    resp.raise_for_status()
    return resp


def get_wikipedia_image_url(session: requests.Session, city: str, country: str) -> str | None:
    url = "https://en.wikipedia.org/w/api.php"
    params = {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrsearch": f"{city} {country}",
        "gsrlimit": 1,
        "prop": "pageimages",
        "piprop": "thumbnail",
        "pithumbsize": IMAGE_WIDTH,
    }
    resp = get_with_retry(session, url, params=params)
    resp.raise_for_status()
    pages = resp.json().get("query", {}).get("pages", {})
    if not pages:
        return None
    first_page = next(iter(pages.values()))
    return first_page.get("thumbnail", {}).get("source")


def get_commons_image_url(session: requests.Session, city: str, country: str) -> str | None:
    """Fallback: search Wikimedia Commons directly for a city photo."""
    url = "https://commons.wikimedia.org/w/api.php"
    params = {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrsearch": f"{city} {country}",
        "gsrnamespace": 6,  # File: namespace
        "gsrlimit": 3,
        "prop": "imageinfo",
        "iiprop": "url|mime",
        "iiurlwidth": IMAGE_WIDTH,
    }
    resp = get_with_retry(session, url, params=params)
    resp.raise_for_status()
    pages = resp.json().get("query", {}).get("pages", {})
    for page in pages.values():
        info = page.get("imageinfo", [{}])[0]
        if info.get("mime", "").startswith("image/") and info.get("thumburl"):
            return info["thumburl"]
    return None


def get_extension(image_url: str) -> str:
    suffix = Path(urlparse(image_url).path).suffix.lower()
    return suffix if suffix in {".jpg", ".jpeg", ".png", ".webp"} else ".jpg"


def download_image(session: requests.Session, image_url: str, dest: Path) -> None:
    resp = get_with_retry(session, image_url, stream=True)
    resp.raise_for_status()
    with dest.open("wb") as f:
        for chunk in resp.iter_content(chunk_size=8192):
            if chunk:
                f.write(chunk)


def save_json(cities: list) -> None:
    OUTPUT_JSON.write_text(
        json.dumps(cities, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )


def main() -> None:
    STAMP_DIR.mkdir(parents=True, exist_ok=True)
    cities = json.loads(INPUT_JSON.read_text(encoding="utf-8"))

    session = requests.Session()
    session.headers.update(HEADERS)

    missed = []

    for index, entry in enumerate(cities, start=1):
        city_id = entry["id"]
        city_name = entry["city"]
        country = entry["country"]

        existing = list(STAMP_DIR.glob(f"{city_id}.*"))
        if existing:
            rel_path = f"/stamps/{existing[0].name}"
            entry["stampImage"] = rel_path
            print(f"[{index}/{len(cities)}] SKIP - {rel_path}")
            continue

        try:
            img_url = get_wikipedia_image_url(session, city_name, country)
            downloaded = False

            if img_url:
                try:
                    ext = get_extension(img_url)
                    dest_path = STAMP_DIR / f"{city_id}{ext}"
                    download_image(session, img_url, dest_path)
                    downloaded = True
                except requests.HTTPError:
                    img_url = None

            if not downloaded:
                commons_url = get_commons_image_url(session, city_name, country)
                if commons_url:
                    ext = get_extension(commons_url)
                    dest_path = STAMP_DIR / f"{city_id}{ext}"
                    download_image(session, commons_url, dest_path)
                    downloaded = True

            if downloaded:
                rel_path = f"/stamps/{dest_path.name}"
                entry["stampImage"] = rel_path
                print(f"[{index}/{len(cities)}] OK   - {rel_path}")
            else:
                print(f"[{index}/{len(cities)}] MISS - {city_name}, {country}")
                missed.append(city_id)

        except Exception as exc:
            print(f"[{index}/{len(cities)}] ERR  - {city_name}: {exc}")
            missed.append(city_id)

  
        if index % 10 == 0:
            save_json(cities)

        time.sleep(DELAY_SECONDS)

    save_json(cities)
    print(f"\nDone. Updated JSON saved to: {OUTPUT_JSON}")
    if missed:
        print(f"Missed ({len(missed)}): {', '.join(missed)}")


if __name__ == "__main__":
    main()