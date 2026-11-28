import { Geolocation, type Position } from '@capacitor/geolocation'
import { Capacitor } from '@capacitor/core'
import type { City, VisitResult } from '../database/schema'
import {
  recordCityVisit,
  getAppSetting,
  setAppSetting
} from '../database/stampRepository'

export const MAX_ALLOWED_ACCURACY_METERS = 150

export interface TrackingUpdateResult {
  accepted: boolean
  reason?: string
  event?: 'SAME_CITY' | 'CITY_ENTERED' | 'CITY_EXIT' | 'NO_OP'
  cityId?: string | null
  recorded?: boolean
  visitResult?: VisitResult
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export function findCityForCoordinates(
  latitude: number,
  longitude: number,
  cities: City[]
): City | null {
  let closestCity: City | null = null
  let minDistance = Infinity

  for (const city of cities) {
    const radius = city.boundaryRadiusKm || 20.0
    const dist = calculateDistanceKm(
      latitude,
      longitude,
      city.coordinates.latitude,
      city.coordinates.longitude
    )

    if (dist <= radius && dist < minDistance) {
      minDistance = dist
      closestCity = city
    }
  }

  return closestCity
}

export class CityEntryStateMachine {
  private currentCityId: string | null = null
  private initialized = false

  public getCurrentCityId(): string | null {
    return this.currentCityId
  }

  public setCurrentCityId(cityId: string | null): void {
    this.currentCityId = cityId
  }

  public async restoreState(): Promise<void> {
    try {
      const saved = await getAppSetting('inside_city_id')
      if (saved) {
        this.currentCityId = saved
      } else {
        this.currentCityId = null
      }
      this.initialized = true
    } catch {
      this.initialized = true
    }
  }


  public async handleLocation(
    latitude: number,
    longitude: number,
    accuracy: number,
    cities: City[]
  ): Promise<TrackingUpdateResult> {
    
    if (
      isNaN(latitude) ||
      isNaN(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return { accepted: false, reason: 'Invalid or out-of-bounds coordinates' }
    }

    
    if (isNaN(accuracy) || accuracy <= 0 || accuracy > MAX_ALLOWED_ACCURACY_METERS) {
      return {
        accepted: false,
        reason: `GPS accuracy (${accuracy}m) exceeds max allowed (${MAX_ALLOWED_ACCURACY_METERS}m)`
      }
    }

    if (!this.initialized) {
      await this.restoreState()
    }

    // 3. Find if coordinates fall within any known city boundary
    const matchedCity = findCityForCoordinates(latitude, longitude, cities)
    const newCityId = matchedCity ? matchedCity.id : null

    // 4. State transitions:
    // Case A: Still in the same city (or still outside)
    if (newCityId === this.currentCityId) {
      return {
        accepted: true,
        event: 'SAME_CITY',
        cityId: this.currentCityId,
        recorded: false
      }
    }

    // Case B: User was in a city, now outside all cities
    if (newCityId === null && this.currentCityId !== null) {
      this.currentCityId = null
      await setAppSetting('inside_city_id', '')
      return {
        accepted: true,
        event: 'CITY_EXIT',
        cityId: null,
        recorded: false
      }
    }

    // Case C: User entered a new city (was either outside, or in another city)
    if (newCityId !== null) {
      const visitResult = await recordCityVisit(
        newCityId,
        latitude,
        longitude,
        accuracy
      )
      this.currentCityId = newCityId
      await setAppSetting('inside_city_id', newCityId)

      return {
        accepted: true,
        event: 'CITY_ENTERED',
        cityId: newCityId,
        recorded: true,
        visitResult
      }
    }

    return { accepted: true, event: 'NO_OP', cityId: null, recorded: false }
  }
}

export const stateMachine = new CityEntryStateMachine()

let watchId: string | null = null

export async function requestLocationPermissions(): Promise<boolean> {
  if (Capacitor.getPlatform() === 'web') {
    if (typeof navigator !== 'undefined' && 'permissions' in navigator) {
      try {
        const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName })
        return status.state === 'granted' || status.state === 'prompt'
      } catch {
        return true
      }
    }
    return true
  }

  try {
    const status = await Geolocation.checkPermissions()
    if (status.location === 'granted') {
      return true
    }

    const requested = await Geolocation.requestPermissions()
    return requested.location === 'granted'
  } catch (err) {
    console.warn('Geolocation permission request error:', err)
    return false
  }
}

export async function startForegroundTracking(
  cities: City[],
  onUpdate?: (result: TrackingUpdateResult) => void
): Promise<boolean> {
  const granted = await requestLocationPermissions()
  if (!granted && Capacitor.getPlatform() !== 'web') {
    console.warn('Location permission not granted for foreground tracking.')
    return false
  }

  await stateMachine.restoreState()

  try {
    // Clear any previous watcher
    if (watchId !== null) {
      await Geolocation.clearWatch({ id: watchId })
      watchId = null
    }

    // Also get immediate single position
    try {
      const currentPos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 10000
      })
      if (currentPos && currentPos.coords) {
        const result = await stateMachine.handleLocation(
          currentPos.coords.latitude,
          currentPos.coords.longitude,
          currentPos.coords.accuracy,
          cities
        )
        if (onUpdate) onUpdate(result)
      }
    } catch (e) {
      console.warn('Initial location check notice:', e)
    }

    watchId = await Geolocation.watchPosition(
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000
      },
      async (position: Position | null, err?: any) => {
        if (err) {
          console.warn('Geolocation watch error:', err)
          return
        }

        if (position && position.coords) {
          const result = await stateMachine.handleLocation(
            position.coords.latitude,
            position.coords.longitude,
            position.coords.accuracy,
            cities
          )
          if (onUpdate) onUpdate(result)
        }
      }
    )

    return true
  } catch (error) {
    console.error('Failed to start location watcher:', error)
    return false
  }
}

export async function stopForegroundTracking(): Promise<void> {
  if (watchId !== null) {
    try {
      await Geolocation.clearWatch({ id: watchId })
    } catch (err) {
      console.warn('Error clearing watch:', err)
    }
    watchId = null
  }
}
