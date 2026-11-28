import { describe, it, expect } from 'vitest'
import { getCityDistance, getRequiredVisits } from '../src/services/visitService'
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
    neighborCityIds: ['gurugram-in', 'noida-in', 'ghaziabad-in', 'faridabad-in'],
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
  },
  {
    id: 'noida-in',
    city: 'Noida',
    country: 'India',
    countryCode: 'IN',
    coordinates: { latitude: 28.5355, longitude: 77.3910 },
    stampImage: '/stamps/noida.svg',
    backgroundImage: '/stamps/noida-bg.svg',
    fact: 'Industrial center',
    neighborCityIds: ['delhi-in', 'greater-noida-in'],
    boundaryId: 'noida-boundary'
  },
  {
    id: 'greater-noida-in',
    city: 'Greater Noida',
    country: 'India',
    countryCode: 'IN',
    coordinates: { latitude: 28.4744, longitude: 77.5040 },
    stampImage: '/stamps/greater-noida.svg',
    backgroundImage: '/stamps/greater-noida-bg.svg',
    fact: 'Planned city',
    neighborCityIds: ['noida-in', 'meerut-in'],
    boundaryId: 'greater-noida-boundary'
  },
  {
    id: 'meerut-in',
    city: 'Meerut',
    country: 'India',
    countryCode: 'IN',
    coordinates: { latitude: 28.9845, longitude: 77.7064 },
    stampImage: '/stamps/meerut.svg',
    backgroundImage: '/stamps/meerut-bg.svg',
    fact: 'Historic city',
    neighborCityIds: ['greater-noida-in', 'muzaffarnagar-in'],
    boundaryId: 'meerut-boundary'
  },
  {
    id: 'muzaffarnagar-in',
    city: 'Muzaffarnagar',
    country: 'India',
    countryCode: 'IN',
    coordinates: { latitude: 29.4727, longitude: 77.7085 },
    stampImage: '/stamps/muzaffarnagar.svg',
    backgroundImage: '/stamps/muzaffarnagar-bg.svg',
    fact: 'Agricultural city',
    neighborCityIds: ['meerut-in'],
    boundaryId: 'muzaffarnagar-boundary'
  },
  {
    id: 'paris-fr',
    city: 'Paris',
    country: 'France',
    countryCode: 'FR',
    coordinates: { latitude: 48.8566, longitude: 2.3522 },
    stampImage: '/stamps/paris.svg',
    backgroundImage: '/stamps/paris-bg.svg',
    fact: 'City of light',
    neighborCityIds: [],
    boundaryId: 'paris-boundary'
  }
]

describe('City Unlocking Algorithm', () => {
  it('identifies starting city with distance 0 and 0 required visits', () => {
    const distance = getCityDistance(testCities, 'delhi-in', 'delhi-in')
    expect(distance).toBe(0)
    expect(getRequiredVisits(distance)).toBe(0)
  })

  it('calculates 1 connection away and requires 5 visits', () => {
    const distance = getCityDistance(testCities, 'delhi-in', 'gurugram-in')
    expect(distance).toBe(1)
    expect(getRequiredVisits(distance)).toBe(5)
  })

  it('calculates 2 connections away and requires 3 visits', () => {
    // Delhi -> Noida (1) -> Greater Noida (2)
    const distance = getCityDistance(testCities, 'delhi-in', 'greater-noida-in')
    expect(distance).toBe(2)
    expect(getRequiredVisits(distance)).toBe(3)
  })

  it('calculates 3 connections away and requires 1 visit', () => {
    // Delhi -> Noida (1) -> Greater Noida (2) -> Meerut (3)
    const distance = getCityDistance(testCities, 'delhi-in', 'meerut-in')
    expect(distance).toBe(3)
    expect(getRequiredVisits(distance)).toBe(1)
  })

  it('handles 4+ connections away and requires 1 visit', () => {
    // Delhi -> Noida (1) -> Greater Noida (2) -> Meerut (3) -> Muzaffarnagar (4)
    const distance = getCityDistance(testCities, 'delhi-in', 'muzaffarnagar-in')
    expect(distance).toBe(4)
    expect(getRequiredVisits(distance)).toBe(1)
  })

  it('handles disconnected cities safely returning Infinity and requires 1 visit', () => {
    const distance = getCityDistance(testCities, 'delhi-in', 'paris-fr')
    expect(distance).toBe(Infinity)
    expect(getRequiredVisits(distance)).toBe(1)
  })

  it('handles missing city IDs safely without crashing', () => {
    const missingHome = getCityDistance(testCities, 'non-existent-city', 'delhi-in')
    expect(missingHome).toBe(Infinity)

    const missingTarget = getCityDistance(testCities, 'delhi-in', 'non-existent-city')
    expect(missingTarget).toBe(Infinity)

    const bothMissing = getCityDistance(testCities, 'fake-1', 'fake-2')
    expect(bothMissing).toBe(Infinity)
  })

  it('throws error for negative distance', () => {
    expect(() => getRequiredVisits(-1)).toThrow('Invalid distance: -1')
  })
})
