import { describe, it, expect, beforeEach } from 'vitest'
import {
  CityEntryStateMachine,
  calculateDistanceKm,
  findCityForCoordinates
} from '../src/services/visitTrackingService'
import { initializeDatabase, closeDatabase, getDatabase } from '../src/database/db'
import { initUserProfile, getCityProgress } from '../src/database/stampRepository'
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
    boundaryId: 'delhi-boundary',
    boundaryRadiusKm: 25.0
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
    boundaryId: 'gurugram-boundary',
    boundaryRadiusKm: 18.0
  }
]

describe('Location & City-Entry State Machine', () => {
  let sm: CityEntryStateMachine

  beforeEach(async () => {
    await closeDatabase()
    await initializeDatabase()
    const db = getDatabase()
    await db.execute(`
      DELETE FROM visit_history;
      DELETE FROM city_progress;
      DELETE FROM user_profile;
      DELETE FROM app_settings;
    `)
    await initUserProfile(testCities, 'delhi-in')
    sm = new CityEntryStateMachine()
    await sm.restoreState()
  })

  it('calculates Haversine distance correctly', () => {
    // Delhi center (28.6139, 77.2090) to Gurugram center (28.4595, 77.0266) is ~24-25 km
    const dist = calculateDistanceKm(28.6139, 77.2090, 28.4595, 77.0266)
    expect(dist).toBeGreaterThan(20)
    expect(dist).toBeLessThan(35)
  })

  it('finds correct city for coordinates within radius', () => {
    // 5 km from Delhi center
    const city = findCityForCoordinates(28.62, 77.21, testCities)
    expect(city?.id).toBe('delhi-in')

    // Far away in the Himalayas / outside all cities
    const far = findCityForCoordinates(32.0, 78.0, testCities)
    expect(far).toBeNull()
  })

  it('rejects poor GPS accuracy (> 150m)', async () => {
    const result = await sm.handleLocation(28.6139, 77.2090, 250, testCities)
    expect(result.accepted).toBe(false)
    expect(result.reason).toContain('exceeds max allowed')
  })

  it('rejects invalid or out-of-bounds coordinates', async () => {
    const nanResult = await sm.handleLocation(NaN, 77.2090, 10, testCities)
    expect(nanResult.accepted).toBe(false)

    const outOfBounds = await sm.handleLocation(95.0, 77.2090, 10, testCities)
    expect(outOfBounds.accepted).toBe(false)
  })

  it('prevents duplicate visits from same-city GPS updates', async () => {
    // First entry to Gurugram
    sm.setCurrentCityId(null)
    const entry1 = await sm.handleLocation(28.4595, 77.0266, 15, testCities)
    expect(entry1.accepted).toBe(true)
    expect(entry1.event).toBe('CITY_ENTERED')
    expect(entry1.recorded).toBe(true)

    const prog1 = await getCityProgress('gurugram-in')
    expect(prog1?.visits).toBe(1)

    // Second GPS update inside Gurugram (moved 200m)
    const update2 = await sm.handleLocation(28.4600, 77.0270, 12, testCities)
    expect(update2.accepted).toBe(true)
    expect(update2.event).toBe('SAME_CITY')
    expect(update2.recorded).toBe(false)

    // Third GPS update inside Gurugram
    const update3 = await sm.handleLocation(28.4590, 77.0260, 8, testCities)
    expect(update3.accepted).toBe(true)
    expect(update3.event).toBe('SAME_CITY')
    expect(update3.recorded).toBe(false)

    // Visits must still be 1!
    const progAfterUpdates = await getCityProgress('gurugram-in')
    expect(progAfterUpdates?.visits).toBe(1)
  })

  it('detects city exit and records a genuine new visit only upon re-entry', async () => {
    sm.setCurrentCityId(null)
    // 1. Enter Gurugram
    const entry = await sm.handleLocation(28.4595, 77.0266, 10, testCities)
    expect(entry.event).toBe('CITY_ENTERED')
    expect(entry.recorded).toBe(true)

    let prog = await getCityProgress('gurugram-in')
    expect(prog?.visits).toBe(1)

    // 2. User moves outside all cities (e.g. rural highway outside boundary)
    const exit = await sm.handleLocation(28.2000, 76.5000, 10, testCities)
    expect(exit.accepted).toBe(true)
    expect(exit.event).toBe('CITY_EXIT')
    expect(exit.recorded).toBe(false)
    expect(sm.getCurrentCityId()).toBeNull()

    // 3. User re-enters Gurugram
    const reEntry = await sm.handleLocation(28.4595, 77.0266, 10, testCities)
    expect(reEntry.accepted).toBe(true)
    expect(reEntry.event).toBe('CITY_ENTERED')
    expect(reEntry.recorded).toBe(true)

    // Visit count must now be 2
    prog = await getCityProgress('gurugram-in')
    expect(prog?.visits).toBe(2)
  })

  it('restores state across application restarts to prevent duplicate visit after restart', async () => {
    // 1. User enters Gurugram
    sm.setCurrentCityId(null)
    await sm.handleLocation(28.4595, 77.0266, 10, testCities)
    expect(sm.getCurrentCityId()).toBe('gurugram-in')

    // 2. Simulate App Crash / Restart: instantiate a new StateMachine instance
    const restartedSm = new CityEntryStateMachine()
    await restartedSm.restoreState()

    // It should recover that the user is inside gurugram-in!
    expect(restartedSm.getCurrentCityId()).toBe('gurugram-in')

    // When GPS location arrives at app launch in Gurugram:
    const launchGps = await restartedSm.handleLocation(28.4595, 77.0266, 10, testCities)
    expect(launchGps.accepted).toBe(true)
    expect(launchGps.event).toBe('SAME_CITY')
    expect(launchGps.recorded).toBe(false) // NO duplicate visit recorded!

    const prog = await getCityProgress('gurugram-in')
    expect(prog?.visits).toBe(1)
  })
})
