import { describe, it, expect, beforeEach } from 'vitest'
import {
  recordCityVisit,
  initUserProfile,
  getCityProgress,
  getUserProfile
} from '../src/database/stampRepository'
import { initializeDatabase, closeDatabase, getDatabase } from '../src/database/db'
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
    fact: 'Capital of India',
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

describe('Collection Rules & Lifecycle', () => {
  beforeEach(async () => {
    await closeDatabase()
    await initializeDatabase()
    const db = getDatabase()
    // Reset test tables
    await db.execute(`
      DELETE FROM visit_history;
      DELETE FROM city_progress;
      DELETE FROM user_profile;
      DELETE FROM app_settings;
    `)
    await initUserProfile(testCities, 'delhi-in')
  })

  it('starting city is automatically unlocked with 1 collection count and 0 remaining visits', async () => {
    const profile = await getUserProfile()
    expect(profile).not.toBeNull()
    expect(profile?.homeCityId).toBe('delhi-in')

    const delhi = await getCityProgress('delhi-in')
    expect(delhi).not.toBeNull()
    expect(delhi?.unlocked).toBe(true)
    expect(delhi?.requiredVisits).toBe(0)
    expect(delhi?.remainingVisits).toBe(0)
    expect(delhi?.collectionCount).toBe(1)
    expect(delhi?.unlockedDate).not.toBeNull()
  })

  it('neighbor city (distance 1) starts locked with required visits = 5 and remaining visits = 5', async () => {
    const gurugram = await getCityProgress('gurugram-in')
    expect(gurugram).not.toBeNull()
    expect(gurugram?.unlocked).toBe(false)
    expect(gurugram?.visits).toBe(0)
    expect(gurugram?.requiredVisits).toBe(5)
    expect(gurugram?.remainingVisits).toBe(5)
    expect(gurugram?.collectionCount).toBe(0)
    expect(gurugram?.unlockedDate).toBeNull()
  })

  it('first visit increases progress by 1, keeps city locked, remaining visits decreases by 1', async () => {
    const res = await recordCityVisit('gurugram-in', 28.4595, 77.0266, 10.0)

    expect(res.visits).toBe(1)
    expect(res.remainingVisits).toBe(4)
    expect(res.collectionCount).toBe(0)
    expect(res.unlocked).toBe(false)
    expect(res.unlockedDate).toBeNull()

    const progress = await getCityProgress('gurugram-in')
    expect(progress?.visits).toBe(1)
    expect(progress?.remainingVisits).toBe(4)
    expect(progress?.unlocked).toBe(false)
    expect(progress?.collectionCount).toBe(0)
  })

  it('unlocks city upon reaching required visits, awards 1 initial stamp, records first unlock date', async () => {
    // Visit 1, 2, 3, 4
    for (let i = 1; i <= 4; i++) {
      await recordCityVisit('gurugram-in', 28.4595, 77.0266, 10.0)
    }

    const beforeUnlock = await getCityProgress('gurugram-in')
    expect(beforeUnlock?.visits).toBe(4)
    expect(beforeUnlock?.remainingVisits).toBe(1)
    expect(beforeUnlock?.unlocked).toBe(false)
    expect(beforeUnlock?.collectionCount).toBe(0)

    // Visit 5: Unlocking visit
    const unlockRes = await recordCityVisit('gurugram-in', 28.4595, 77.0266, 10.0)
    expect(unlockRes.visits).toBe(5)
    expect(unlockRes.remainingVisits).toBe(0)
    expect(unlockRes.unlocked).toBe(true)
    expect(unlockRes.collectionCount).toBe(1)
    expect(unlockRes.unlockedDate).not.toBeNull()

    const gurugram = await getCityProgress('gurugram-in')
    expect(gurugram?.unlocked).toBe(true)
    expect(gurugram?.collectionCount).toBe(1)
    expect(gurugram?.remainingVisits).toBe(0)
    expect(gurugram?.unlockedDate).toBe(unlockRes.unlockedDate)
  })

  it('subsequent repeat visits after unlocking add to collection count and preserve original unlock date', async () => {
    // Unlock first (5 visits)
    for (let i = 1; i <= 5; i++) {
      await recordCityVisit('gurugram-in', 28.4595, 77.0266, 10.0)
    }

    const unlockedState = await getCityProgress('gurugram-in')
    const originalUnlockDate = unlockedState?.unlockedDate
    expect(originalUnlockDate).toBeTruthy()
    expect(unlockedState?.collectionCount).toBe(1)

    // Wait a brief tick to ensure time advances
    await new Promise(r => setTimeout(r, 20))

    // Visit 6: First repeat re-entry
    const visit6 = await recordCityVisit('gurugram-in', 28.4595, 77.0266, 10.0)
    expect(visit6.visits).toBe(6)
    expect(visit6.collectionCount).toBe(2)
    expect(visit6.unlocked).toBe(true)
    expect(visit6.unlockedDate).toBe(originalUnlockDate) // Preserved!

    // Visit 7: Second repeat re-entry
    const visit7 = await recordCityVisit('gurugram-in', 28.4595, 77.0266, 10.0)
    expect(visit7.visits).toBe(7)
    expect(visit7.collectionCount).toBe(3)
    expect(visit7.unlocked).toBe(true)
    expect(visit7.unlockedDate).toBe(originalUnlockDate) // Never overwritten!

    // Check DB record
    const finalProg = await getCityProgress('gurugram-in')
    expect(finalProg?.collectionCount).toBe(3)
    expect(finalProg?.unlockedDate).toBe(originalUnlockDate)
    expect(finalProg?.unlocked).toBe(true)
  })

  it('never relocks an already unlocked city', async () => {
    // Start unlocked Delhi
    const delhi = await getCityProgress('delhi-in')
    expect(delhi?.unlocked).toBe(true)

    const visit = await recordCityVisit('delhi-in', 28.6139, 77.2090, 10.0)
    expect(visit.unlocked).toBe(true)
    expect(visit.collectionCount).toBe(2)

    const updated = await getCityProgress('delhi-in')
    expect(updated?.unlocked).toBe(true)
  })
})
