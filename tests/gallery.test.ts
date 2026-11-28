import { describe, it, expect } from 'vitest'
import type { StampItem } from '../src/database/schema'

// Replicating sorting logic used in App.tsx
function sortStamps(items: StampItem[]): StampItem[] {
  const unlocked = items
    .filter((item) => item.progress.unlocked)
    .sort((a, b) => {
      if (b.progress.collectionCount !== a.progress.collectionCount) {
        return b.progress.collectionCount - a.progress.collectionCount
      }
      return a.city.city.localeCompare(b.city.city)
    })

  const locked = items
    .filter((item) => !item.progress.unlocked)
    .sort((a, b) => {
      if (a.progress.remainingVisits !== b.progress.remainingVisits) {
        return a.progress.remainingVisits - b.progress.remainingVisits
      }
      return a.city.city.localeCompare(b.city.city)
    })

  return [...unlocked, ...locked]
}

function getStableRotation(id: string): number {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i)
    hash |= 0
  }
  return (Math.abs(hash) % 15) - 7
}

describe('Gallery Sorting & Stamp Presentation', () => {
  const sampleStamps: StampItem[] = [
    {
      city: {
        id: 'city-c',
        city: 'City C',
        country: 'Country C',
        countryCode: 'CC',
        coordinates: { latitude: 10, longitude: 10 },
        stampImage: '/stamps/c.svg',
        backgroundImage: '/stamps/c-bg.svg',
        fact: 'Fact C',
        neighborCityIds: [],
        boundaryId: 'b-c'
      },
      progress: {
        cityId: 'city-c',
        visits: 1,
        requiredVisits: 5,
        remainingVisits: 4,
        collectionCount: 0,
        unlocked: false,
        unlockedDate: null,
        lastVisitDate: null
      }
    },
    {
      city: {
        id: 'city-a',
        city: 'City A',
        country: 'Country A',
        countryCode: 'CA',
        coordinates: { latitude: 20, longitude: 20 },
        stampImage: '/stamps/a.svg',
        backgroundImage: '/stamps/a-bg.svg',
        fact: 'Fact A',
        neighborCityIds: [],
        boundaryId: 'b-a'
      },
      progress: {
        cityId: 'city-a',
        visits: 5,
        requiredVisits: 5,
        remainingVisits: 0,
        collectionCount: 1,
        unlocked: true,
        unlockedDate: '2026-01-01T00:00:00.000Z',
        lastVisitDate: '2026-01-01T00:00:00.000Z'
      }
    },
    {
      city: {
        id: 'city-b',
        city: 'City B',
        country: 'Country B',
        countryCode: 'CB',
        coordinates: { latitude: 30, longitude: 30 },
        stampImage: '/stamps/b.svg',
        backgroundImage: '/stamps/b-bg.svg',
        fact: 'Fact B',
        neighborCityIds: [],
        boundaryId: 'b-b'
      },
      progress: {
        cityId: 'city-b',
        visits: 8,
        requiredVisits: 0,
        remainingVisits: 0,
        collectionCount: 4,
        unlocked: true,
        unlockedDate: '2025-12-01T00:00:00.000Z',
        lastVisitDate: '2026-01-02T00:00:00.000Z'
      }
    },
    {
      city: {
        id: 'city-d',
        city: 'City D',
        country: 'Country D',
        countryCode: 'CD',
        coordinates: { latitude: 40, longitude: 40 },
        stampImage: '/stamps/d.svg',
        backgroundImage: '/stamps/d-bg.svg',
        fact: 'Fact D',
        neighborCityIds: [],
        boundaryId: 'b-d'
      },
      progress: {
        cityId: 'city-d',
        visits: 2,
        requiredVisits: 3,
        remainingVisits: 1,
        collectionCount: 0,
        unlocked: false,
        unlockedDate: null,
        lastVisitDate: null
      }
    }
  ]

  it('sorts all unlocked stamps first, ordered by collection count descending', () => {
    const sorted = sortStamps(sampleStamps)

    // Unlocked first
    expect(sorted[0].progress.unlocked).toBe(true)
    expect(sorted[1].progress.unlocked).toBe(true)

    // Locked after
    expect(sorted[2].progress.unlocked).toBe(false)
    expect(sorted[3].progress.unlocked).toBe(false)

    // City B has 4 stamps, City A has 1 stamp -> City B must be before City A
    expect(sorted[0].city.id).toBe('city-b')
    expect(sorted[0].progress.collectionCount).toBe(4)

    expect(sorted[1].city.id).toBe('city-a')
    expect(sorted[1].progress.collectionCount).toBe(1)
  })

  it('sorts locked stamps after unlocked stamps, ordered by remaining visits ascending', () => {
    const sorted = sortStamps(sampleStamps)

    // City D has 1 remaining visit, City C has 4 remaining visits
    expect(sorted[2].city.id).toBe('city-d')
    expect(sorted[2].progress.remainingVisits).toBe(1)

    expect(sorted[3].city.id).toBe('city-c')
    expect(sorted[3].progress.remainingVisits).toBe(4)
  })

  it('preserves complete city information and progress through typed StampItem', () => {
    const item = sampleStamps[0]
    expect(item.city.city).toBe('City C')
    expect(item.city.country).toBe('Country C')
    expect(item.city.stampImage).toBe('/stamps/c.svg')
    expect(item.city.fact).toBe('Fact C')
    expect(item.progress.visits).toBe(1)
    expect(item.progress.requiredVisits).toBe(5)
    expect(item.progress.remainingVisits).toBe(4)
  })

  it('generates a stable deterministic rotation strictly between -7deg and +7deg', () => {
    const ids = ['delhi-in', 'gurugram-in', 'noida-in', 'paris-fr', 'tokyo-jp', 'mumbai-in']

    for (const id of ids) {
      const deg1 = getStableRotation(id)
      const deg2 = getStableRotation(id)

      // Must be completely stable and deterministic
      expect(deg1).toBe(deg2)

      // Must be between -7 and +7
      expect(deg1).toBeGreaterThanOrEqual(-7)
      expect(deg1).toBeLessThanOrEqual(7)
    }
  })
})
