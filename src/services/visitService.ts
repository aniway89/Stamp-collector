import type { City } from '../database/schema'

export const NEIGHBOR_RADIUS_KM = 50

export function calculateCityDistanceKm(
  cityA: City,
  cityB:City
): number {
  const toRadians = (degrees:number) => (degrees * Math.PI)/180
  const earthRadiusKm = 6371

  const latitudeDifference = toRadians(
    cityB.coordinates.latitude - cityA.coordinates.latitude
  )
  const longitudeDifference = toRadians(
    cityB.coordinates.longitude - cityA.coordinates.longitude
  )

  const latitudeA = toRadians(cityA.coordinates.latitude)
  const latitudeB = toRadians(cityB.coordinates.latitude)

  const rawA =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(latitudeA) *
      Math.cos(latitudeB) *
      Math.sin(longitudeDifference / 2) ** 2

  const a = Math.min(1, Math.max(0, rawA))

  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}



export function getCityDistance(
  cities: City[],
  homeCityId: string,
  targetCityId: string
): number {
  
  if (!Array.isArray(cities) || cities.length === 0) return Infinity
  if (!homeCityId || !targetCityId) return Infinity
  

  const homeCity = cities.find((city) => city.id === homeCityId)
  const targetCity = cities.find((city) => city.id === targetCityId)

  if (!homeCity || !targetCity) return Infinity
  if (homeCityId === targetCityId) return 0

  const firstLevelCities = cities.filter((city) => {
    if (city.id === homeCityId) return false
    return calculateCityDistanceKm(homeCity, city) <= NEIGHBOR_RADIUS_KM
  })

  const isFirstLevel = firstLevelCities.some(
    (city) => city.id === targetCityId
  )

  if (isFirstLevel) return 1

  const isSecondLevel = firstLevelCities.some(
    (firstLevelCity) =>
      firstLevelCity.id !== targetCityId &&
      calculateCityDistanceKm(firstLevelCity, targetCity) <= NEIGHBOR_RADIUS_KM
  )

  return isSecondLevel ? 2 : Infinity
}

export function getRequiredVisits(distance: number): number {
  if (distance < 0 || Number.isNaN(distance)) {
    throw new Error(`Invalid distance: ${distance}`)
  }

  if (distance === 0) return 0
  if (distance === 1) return 5
  if (distance === 2) return 3

  return 1
}
