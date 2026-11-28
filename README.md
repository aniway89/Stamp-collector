# Stamp-collector
*An app made to make visiting cities more fun.*
  Every city you visit gives you a chance to unlock its own stamp. Collect stamps from different cities, build your collection, and keep track of the places you've explored.

  The app also shares a small fact about each city, so you can learn something new along the way.

  You can stack your collected stamps and watch your collection grow as you travel.


## Screenshots

<p align="center">
  <img src="./Screenshots/Onboarding.png" width="150">
  <img src="./Screenshots/Home.png" width="150">
  <img src="./Screenshots/Place_Details.png" width="150">
</p>



## Tech Stack
  - **Vite + Reac** - Frontend Development.
  - **Typescrip** - Application logic.
  - **Capacito** - Building native Android and Ios App.
    > Cant able to build the ios version of app because i dont have any iso device to test it on. 
  - **SCSS and CSS** - Styling and UI Design.
  - **Json** - City Data and stamp information.

## Project Major files


  | File / Folder | Purpose |
  |---|---|
  |`src/data/cities.json` | City information, coordinates, and stamp data. | 
  |`src/services` | Location and visit-tracking logic.|
  |`src/database/` | Data structures and application types. |
  |`src/App.tsx` | Main application logic and screen management. |
  |`src/Stamp.tsx` | Stamp gallery and collection interface. |
| `src/Stamp_info.tsx` | Individual city stamp details. |
| `src/Onboarding.tsx` | First-time user introduction. |
| `src/Loading.tsx` | Application loading screen. |



## Running Locally 

``` bash 
# Clone the repository
git clone https://github.com/aniway89/stamp-collector.git

# Navigate into the project
cd stamp-collector

# Install dependencies
npm install

# Start Development server
npm run dev

```

## Building for Android

```bash
npm run build
npx cap sync android
npx cap open android
```
> you can also download it as i already build it. 
  [**Download Stamp Collector (APK)**](https://github.com/aniway89/Stamp-collector/releases/download/APK/Stamp-collector.apk)


*made because I never abel to travel across cities.*

*I have a collection 2 cities, How many you get?*



