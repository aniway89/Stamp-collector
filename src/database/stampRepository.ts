import { ensureDatabase, persistDatabase } from './db'
import type {
  City,
  CityProgress,
  UserProfile,
  VisitRecord,
  VisitResult
} from './schema'
import { getCityDistance, getRequiredVisits } from '../services/visitService'

let profileInitialization: Promise<UserProfile> | null = null

export function initUserProfile(
  cities: City[],
  initialCityId = 'delhi-in'
): Promise<UserProfile> {
  if (!profileInitialization) {
    profileInitialization = initializeUserProfile(
      cities,
      initialCityId
    ).finally(() => {
      profileInitialization = null
    })
  }

  return profileInitialization
}

async function initializeUserProfile(
  cities: City[],
  initialCityId = 'delhi-in'
): Promise<UserProfile> {
  const db = await ensureDatabase()
  const now = new Date().toISOString()

  const profileQuery = await db.query(
    'SELECT * FROM user_profile WHERE id = 1'
  )

  let homeCityId = initialCityId
  let installedAt = now
  let lastKnownCityId: string | null = initialCityId

  if (profileQuery.values && profileQuery.values.length > 0) {
    const existingProfile = profileQuery.values[0]
    homeCityId = existingProfile.home_city_id as string
    installedAt = existingProfile.installed_at as string
    lastKnownCityId =
      (existingProfile.last_known_city_id as string) || homeCityId
  } else {
    const foundHomeCity = cities.find((city) => city.id === initialCityId)

    if (!foundHomeCity && cities.length > 0) {
      homeCityId = cities[0].id
    }

    lastKnownCityId = homeCityId

    await db.run(
      `INSERT INTO user_profile (id, home_city_id, installed_at, last_known_city_id)
       VALUES (1, ?, ?, ?)`,
      [homeCityId, installedAt, lastKnownCityId]
    )
  }

  const progressQuery = await db.query('SELECT * FROM city_progress')
  const existingProgress = new Map<string, any>(
    (progressQuery.values || []).map(
      (row: any) => [row.city_id as string, row] as [string, any]
    )
  )

  for (const city of cities) {
    const distanceLevel = getCityDistance(cities, homeCityId, city.id)
    const requiredVisits = getRequiredVisits(distanceLevel)
    const isStartingCity = city.id === homeCityId
    const existing = existingProgress.get(city.id)

    if (existing) {
      const visits = Number(existing.visits) || 0
      const wasUnlocked = Number(existing.unlocked) === 1
      const isUnlocked = isStartingCity || wasUnlocked || visits >= requiredVisits

      const collectionCount = Number(existing.collection_count) || 0
      const updatedCollectionCount =
        isUnlocked && collectionCount === 0 ? 1 : collectionCount

      const unlockedDate = existing.unlocked_date as string | null
      const updatedUnlockedDate = isUnlocked
        ? unlockedDate || (existing.last_visit_date as string | null) || now
        : null

      const remainingVisits = isUnlocked
        ? 0
        : Math.max(0, requiredVisits - visits)

      await db.run(
        `UPDATE city_progress
         SET required_visits = ?,
             remaining_visits = ?,
             unlocked = ?,
             collection_count = ?,
             unlocked_date = ?
         WHERE city_id = ?`,
        [
          requiredVisits,
          remainingVisits,
          isUnlocked ? 1 : 0,
          updatedCollectionCount,
          updatedUnlockedDate,
          city.id
        ]
      )

      continue
    }

    const visits = isStartingCity ? 1 : 0
    const unlocked = isStartingCity ? 1 : 0
    const remainingVisits = isStartingCity ? 0 : requiredVisits
    const collectionCount = isStartingCity ? 1 : 0
    const unlockedDate = isStartingCity ? installedAt : null
    const lastVisitDate = isStartingCity ? installedAt : null

    await db.run(
      `INSERT INTO city_progress
       (city_id, visits, required_visits, remaining_visits, collection_count, unlocked, unlocked_date, last_visit_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        city.id,
        visits,
        requiredVisits,
        remainingVisits,
        collectionCount,
        unlocked,
        unlockedDate,
        lastVisitDate
      ]
    )

    if (isStartingCity) {
      const visitId = crypto.randomUUID()

      await db.run(
        `INSERT INTO visit_history
         (id, city_id, visited_at, latitude, longitude, accuracy)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          visitId,
          city.id,
          installedAt,
          city.coordinates.latitude,
          city.coordinates.longitude,
          10
        ]
      )
    }
  }

  await persistDatabase()

  return {
    id: 1,
    homeCityId,
    installedAt,
    lastKnownCityId
  }
}

export async function getUserProfile(): Promise<UserProfile | null> {
  const db = await ensureDatabase()
  const res = await db.query('SELECT * FROM user_profile WHERE id = 1')

  if (!res.values || res.values.length === 0) return null

  const row = res.values[0]

  return {
    id: Number(row.id),
    homeCityId: row.home_city_id as string,
    installedAt: row.installed_at as string,
    lastKnownCityId: (row.last_known_city_id as string) || null
  }
}

export async function getCityProgress(
  cityId: string
): Promise<CityProgress | null> {
  const db = await ensureDatabase()
  const res = await db.query(
    'SELECT * FROM city_progress WHERE city_id = ?',
    [cityId]
  )

  if (!res.values || res.values.length === 0) return null

  const row = res.values[0]

  return {
    cityId: row.city_id as string,
    visits: Number(row.visits),
    requiredVisits: Number(row.required_visits),
    remainingVisits: Number(row.remaining_visits),
    collectionCount: Number(row.collection_count),
    unlocked: Number(row.unlocked) === 1,
    unlockedDate: (row.unlocked_date as string) || null,
    lastVisitDate: (row.last_visit_date as string) || null
  }
}

export async function getAllCityProgress(): Promise<CityProgress[]> {
  const db = await ensureDatabase()
  const res = await db.query('SELECT * FROM city_progress')

  if (!res.values) return []

  return res.values.map((row: any) => ({
    cityId: row.city_id as string,
    visits: Number(row.visits),
    requiredVisits: Number(row.required_visits),
    remainingVisits: Number(row.remaining_visits),
    collectionCount: Number(row.collection_count),
    unlocked: Number(row.unlocked) === 1,
    unlockedDate: (row.unlocked_date as string) || null,
    lastVisitDate: (row.last_visit_date as string) || null
  }))
}

export async function recordCityVisit(
  cityId: string,
  latitude: number,
  longitude: number,
  accuracy: number
): Promise<VisitResult> {
  const db = await ensureDatabase()
  const visitId = crypto.randomUUID()
  const now = new Date().toISOString()

  const progress = await db.query(
    'SELECT * FROM city_progress WHERE city_id = ?',
    [cityId]
  )

  if (!progress.values || progress.values.length === 0) {
    throw new Error(`City ${cityId} does not exist in user collection`)
  }

  const current = progress.values[0]
  const currentVisits = Number(current.visits)
  const requiredVisits = Number(current.required_visits)
  const wasUnlocked = Number(current.unlocked) === 1
  const newVisits = currentVisits + 1
  const isUnlockedNow = wasUnlocked || newVisits >= requiredVisits

  const collectionCount = wasUnlocked
    ? Number(current.collection_count) + 1
    : isUnlockedNow
      ? 1
      : 0

  const unlockedDate = wasUnlocked
    ? (current.unlocked_date as string)
    : isUnlockedNow
      ? now
      : null

  const remainingVisits = isUnlockedNow
    ? 0
    : Math.max(0, requiredVisits - newVisits)

  await db.execute('BEGIN TRANSACTION;')

  try {
    await db.run(
      `INSERT INTO visit_history
       (id, city_id, visited_at, latitude, longitude, accuracy)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [visitId, cityId, now, latitude, longitude, accuracy],
      true
    )

    await db.run(
      `UPDATE city_progress
       SET visits = ?,
           remaining_visits = ?,
           collection_count = ?,
           unlocked = ?,
           unlocked_date = ?,
           last_visit_date = ?
       WHERE city_id = ?`,
      [
        newVisits,
        remainingVisits,
        collectionCount,
        isUnlockedNow ? 1 : 0,
        unlockedDate,
        now,
        cityId
      ]
    )

    await db.run(
      `UPDATE user_profile
       SET last_known_city_id = ?
       WHERE id = 1`,
      [cityId]
    )

    await db.run(
      `INSERT OR REPLACE INTO app_settings (key, value)
       VALUES ('inside_city_id', ?)`,
      [cityId]
    )

    await db.execute('COMMIT;')
    await persistDatabase()

    return {
      visits: newVisits,
      remainingVisits,
      collectionCount,
      unlocked: isUnlockedNow,
      unlockedDate
    }
  } catch (error) {
    try {
      await db.execute('ROLLBACK;')
    } catch (rollbackError) {
      console.warn('Rollback failed:', rollbackError)
    }

    throw error
  }
}

export async function getVisitHistory(
  cityId?: string
): Promise<VisitRecord[]> {
  const db = await ensureDatabase()

  let query = 'SELECT * FROM visit_history ORDER BY visited_at DESC'
  let params: any[] = []

  if (cityId) {
    query =
      'SELECT * FROM visit_history WHERE city_id = ? ORDER BY visited_at DESC'
    params = [cityId]
  }

  const res = await db.query(query, params)

  if (!res.values) return []

  return res.values.map((row: any) => ({
    id: row.id as string,
    cityId: row.city_id as string,
    visitedAt: row.visited_at as string,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    accuracy: Number(row.accuracy)
  }))
}

export async function getAppSetting(key: string): Promise<string | null> {
  const db = await ensureDatabase()
  const res = await db.query(
    'SELECT value FROM app_settings WHERE key = ?',
    [key]
  )

  if (!res.values || res.values.length === 0) return null

  return res.values[0].value as string
}

export async function setAppSetting(
  key: string,
  value: string
): Promise<void> {
  const db = await ensureDatabase()

  await db.run(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
    [key, value]
  )

  await persistDatabase()
}
