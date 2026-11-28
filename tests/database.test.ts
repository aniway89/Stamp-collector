import { describe, it, expect, beforeEach } from 'vitest'
import {
  initializeDatabase,
  closeDatabase,
  getDatabase,
  persistDatabase
} from '../src/database/db'
import {
  initUserProfile,
  getUserProfile,
  getCityProgress,
  recordCityVisit,
  getVisitHistory
} from '../src/database/stampRepository'
import type { City } from '../src/database/schema'

const testCities: City[] = [
  {
    id: 'delhi-in',
    city: 'Delhi',
    country: 'India',
    countryCode: 'IN',
    coordinates: { latitude: 28.6139, longitude: 77.2090 },
    stampImage: '/stamps/delhi.svg',
    backgroundImage: '/stamps/delhi-bg.svg',
    fact: 'Capital',
    neighborCityIds: ['gurugram-in'],
    boundaryId: 'delhi-boundary'
  },
  {
    id: 'gurugram-in',
    city: 'Gurugram',
    country: 'India',
    countryCode: 'IN',
    coordinates: { latitude: 28.4595, longitude: 77.0266 },
    stampImage: '/stamps/gurugram.svg',
    backgroundImage: '/stamps/gurugram-bg.svg',
    fact: 'Tech hub',
    neighborCityIds: ['delhi-in'],
    boundaryId: 'gurugram-boundary'
  }
]

describe('Database Reliability & Persistence', () => {
  beforeEach(async () => {
    await closeDatabase()
  })

  it('initializes database with version 1 and creates required schema tables', async () => {
    const db = await initializeDatabase()
    expect(db).toBeDefined()

    const versionRes = await db.query('PRAGMA user_version;')
    const version = Object.values(versionRes.values![0])[0]
    expect(version).toBe(1)

    // Verify tables exist
    const tablesRes = await db.query(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('user_profile', 'city_progress', 'visit_history', 'app_settings')"
    )
    const tableNames = (tablesRes.values || []).map((r: any) => r.name)
    expect(tableNames).toContain('user_profile')
    expect(tableNames).toContain('city_progress')
    expect(tableNames).toContain('visit_history')
    expect(tableNames).toContain('app_settings')
  })

  it('repeated initialization is idempotent and returns the same open instance without race conditions', async () => {
    const [db1, db2, db3] = await Promise.all([
      initializeDatabase(),
      initializeDatabase(),
      initializeDatabase()
    ])

    expect(db1).toBe(db2)
    expect(db2).toBe(db3)
    const isOpen = await db1.isDBOpen()
    expect(isOpen.result).toBe(true)
  })

  it('preserves existing database and user data on subsequent initialization', async () => {
    await initializeDatabase()
    const db = getDatabase()
    await db.execute(`
      DELETE FROM visit_history;
      DELETE FROM city_progress;
      DELETE FROM user_profile;
    `)

    await initUserProfile(testCities, 'delhi-in')
    await recordCityVisit('gurugram-in', 28.45, 77.02, 10)

    const beforeProgress = await getCityProgress('gurugram-in')
    expect(beforeProgress?.visits).toBe(1)

    // Simulate closing and re-initializing the database (like app restart)
    await closeDatabase()
    await initializeDatabase()
    await initUserProfile(testCities, 'delhi-in') // Normal startup init

    // Existing progress must NOT be reset!
    const afterProgress = await getCityProgress('gurugram-in')
    expect(afterProgress?.visits).toBe(1)
    expect(afterProgress?.cityId).toBe('gurugram-in')
  })

  it('rolls back failed transactions cleanly without partial writes', async () => {
    await initializeDatabase()
    const db = getDatabase()
    await db.execute(`
      DELETE FROM visit_history;
      DELETE FROM city_progress;
      DELETE FROM user_profile;
    `)
    await initUserProfile(testCities, 'delhi-in')

    const initialHistory = await getVisitHistory()
    const initialCount = initialHistory.length

    // Attempt to record a visit for a non-existent city to trigger an error
    await expect(
      recordCityVisit('non-existent-city', 28.0, 77.0, 10)
    ).rejects.toThrow()

    // Visit history count must remain unchanged
    const afterHistory = await getVisitHistory()
    expect(afterHistory.length).toBe(initialCount)
  })

  it('persists data successfully and supports database reopening', async () => {
    await initializeDatabase()
    const db = getDatabase()
    await db.execute(`
      DELETE FROM visit_history;
      DELETE FROM city_progress;
      DELETE FROM user_profile;
    `)
    await initUserProfile(testCities, 'delhi-in')

    await recordCityVisit('gurugram-in', 28.4595, 77.0266, 12)
    await persistDatabase()

    await closeDatabase()

    // Reopen
    await initializeDatabase()
    const profile = await getUserProfile()
    expect(profile?.homeCityId).toBe('delhi-in')

    const prog = await getCityProgress('gurugram-in')
    expect(prog?.visits).toBe(1)

    const history = await getVisitHistory('gurugram-in')
    expect(history.length).toBe(1)
    expect(history[0].accuracy).toBe(12)
  })
})
