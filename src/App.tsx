
import { useEffect, useState, useMemo } from 'react'
import './App.css'
import { Preferences } from '@capacitor/preferences'
import { calculateCityDistanceKm } from './services/visitService'
import Top_bar from './components/top_bar'
import Stamp from './Stamp'
import Stamp_info from './Stamp_info'
import Onboarding from './onboarding'
import Loading from './Loading'
import './Onboarding.css'
import citiesDataRaw from './data/cities.json'
import type { City, CityProgress, StampItem } from './database/schema'
import { initializeDatabase } from './database/db'
import {
  initUserProfile,
  getAllCityProgress
} from './database/stampRepository'
import {
  startForegroundTracking,
  stopForegroundTracking
} from './services/visitTrackingService'
import { App as CapacitorApp } from '@capacitor/app'

const citiesData: City[] = citiesDataRaw as City[]

function App() {
  const [progressMap, setProgressMap] = useState<Map<string, CityProgress>>(new Map())
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null)

  const [appReady, setAppReady] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [showLoading, setShowLoading] = useState(false)

  const [loading, setLoading] = useState(true)
  const [initError, setInitError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    const initializeApp = async () => {
      try {
        const { value } = await Preferences.get({
          key: 'onboarding_completed'
        })

        if (!isMounted) return

        if (value !== 'true') {
          setShowOnboarding(true)
          return
        }

        setShowLoading(true)

        await new Promise(resolve => setTimeout(resolve, 1000))

        if (!isMounted) return

        setShowLoading(false)
        setAppReady(true)
      } catch (error) {
        console.error('App initialization failed:', error)
        if (isMounted) {
          setInitError('Unable to initialize the app.')
        }
      }
    }

    void initializeApp()

    return () => {
      isMounted = false
    }
  }, [])

  const completeOnboarding = async () => {
    try {
      await Preferences.set({
        key: 'onboarding_completed',
        value: 'true'
      })

      setShowOnboarding(false)
      setShowLoading(true)

      await new Promise(resolve => setTimeout(resolve, 5000))

      setShowLoading(false)
      setAppReady(true)
    } catch (error) {
      console.error('Failed to save onboarding:', error)
      setInitError('Unable to save onboarding progress.')
    }
  }

  useEffect(() => {
    if (!appReady) return

    let isMounted = true

    const loadCollection = async () => {
      try {
        await initializeDatabase()
        await initUserProfile(citiesData)

        const allProgress = await getAllCityProgress()

        if (!isMounted) return

        const map = new Map<string, CityProgress>()

        for (const p of allProgress) {
          map.set(p.cityId, p)
        }

        setProgressMap(map)

        void startForegroundTracking(citiesData, (result) => {
          if (result.recorded && isMounted) {
            void getAllCityProgress().then((updatedProgress) => {
              if (!isMounted) return

              const updatedMap = new Map<string, CityProgress>()

              for (const p of updatedProgress) {
                updatedMap.set(p.cityId, p)
              }

              setProgressMap(updatedMap)
            })
          }
        })
      } catch (err: any) {
        if (!isMounted) return
        console.error('Failed to load collection database:', err)
        setInitError(err?.message || 'Database initialization error')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadCollection()

    return () => {
      isMounted = false
      void stopForegroundTracking()
    }
  }, [appReady])

  useEffect(() => {
    const listener = CapacitorApp.addListener('backButton', () => {
      if (showOnboarding || showLoading || !appReady) return

      if (selectedCityId !== null) {
        setSelectedCityId(null)
      } else {
        void CapacitorApp.exitApp()
      }
    })

    return () => {
      void listener.then(handle => handle.remove())
    }
  }, [selectedCityId, showOnboarding, showLoading, appReady])

  const sortedStamps = useMemo<StampItem[]>(() => {
    const homeCityId = 'delhi-in'

    const homeCity = citiesData.find(
      city => city.id === homeCityId
    )

    const items: StampItem[] = citiesData.map(city => {
      const prog = progressMap.get(city.id) || {
        cityId: city.id,
        visits: 0,
        requiredVisits: 1,
        remainingVisits: 1,
        collectionCount: 0,
        unlocked: false,
        unlockedDate: null,
        lastVisitDate: null
      }

      return { city, progress: prog }
    })

    return items.sort((a, b) => {
      if (a.city.id === homeCityId) return -1
      if (b.city.id === homeCityId) return 1

      if (!homeCity) return 0

      return (
        calculateCityDistanceKm(homeCity, a.city) -
        calculateCityDistanceKm(homeCity, b.city)
      )
    })
  }, [progressMap])

  const selectedItem = useMemo<StampItem | null>(() => {
    if (!selectedCityId) return null

    return sortedStamps.find(
      item => item.city.id === selectedCityId
    ) || null
  }, [selectedCityId, sortedStamps])

  const unlockedCount = useMemo(() => {
    return sortedStamps.filter(s => s.progress.unlocked).length
  }, [sortedStamps])

  if (showOnboarding) {
    return <Onboarding onComplete={completeOnboarding} />
  }

  if (showLoading || !appReady) {
    return <Loading />
  }

  if (initError && !appReady) {
    return <div>{initError}</div>
  }

  if (selectedItem) {
    const { city, progress } = selectedItem

    const locationString =
      `${city.coordinates.latitude.toFixed(4)}° N, ${city.coordinates.longitude.toFixed(4)}° E`

    return (
      <Stamp_info
        city={city.city}
        country={city.country}
        stampImage={city.stampImage}
        backgroundImage={city.stampImage}
        fact={city.fact}
        unlockedDate={progress.unlockedDate}
        collectionCount={progress.collectionCount}
        location={locationString}
        unlocked={progress.unlocked}
        visits={progress.visits}
        requiredVisits={progress.requiredVisits}
        remainingVisits={progress.remainingVisits}
        onClose={() => setSelectedCityId(null)}
      />
    )
  }

  return (
    <>
      <Top_bar
        unlockedCount={unlockedCount}
        totalCities={citiesData.length}
      />

      <h1 className="Collecton">Stamp Collection</h1>

      {loading && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
          Loading stamp collection...
        </div>
      )}

      {initError && (
        <div style={{ textAlign: 'center', padding: '20px', color: '#b00' }}>
          Database Error: {initError}
        </div>
      )}

      <div className="stamp-grid">
        {sortedStamps.map(item => (
          <Stamp
            key={item.city.id}
            id={item.city.id}
            city={item.city.city}
            country={item.city.country}
            stampImage={item.city.stampImage}
            collectionCount={item.progress.collectionCount}
            requiredVisits={item.progress.requiredVisits}
            visits={item.progress.visits}
            remainingVisits={item.progress.remainingVisits}
            unlocked={item.progress.unlocked}
            onClick={() => setSelectedCityId(item.city.id)}
          />
        ))}
      </div>
    </>
  )
}

export default App
