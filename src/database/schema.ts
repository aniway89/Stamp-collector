export interface CityCoordinates {
  latitude: number
  longitude: number
}

export interface City {
  id: string
  city: string
  country: string
  countryCode: string
  coordinates: CityCoordinates
  stampImage: string
  backgroundImage: string
  fact: string
  neighborCityIds: string[]
  boundaryId: string
  boundaryRadiusKm?: number
}

export interface CityProgress {
  cityId: string
  visits: number
  requiredVisits: number
  remainingVisits: number
  collectionCount: number
  unlocked: boolean
  unlockedDate: string | null
  lastVisitDate: string | null
}

export interface VisitRecord {
  id: string
  cityId: string
  visitedAt: string
  latitude: number
  longitude: number
  accuracy: number
}

export interface UserProfile {
  id: number
  homeCityId: string
  installedAt: string
  lastKnownCityId: string | null
}

export interface StampItem {
  city: City
  progress: CityProgress
}

export interface VisitResult {
  visits: number
  remainingVisits: number
  collectionCount: number
  unlocked: boolean
  unlockedDate: string | null
}
