import { useEffect, useState } from 'react'
import { subscribeToMeasurements } from '../services/measurementService'
import { isFirebaseConfigured } from '../firebase/config'
import { MOCK_MEASUREMENTS } from '../data/mockData'
import type { Measurement } from '../types'

export interface UseMeasurementsResult {
  measurements: Measurement[]
  loading: boolean
  error: string | null
}

/**
 * Live-subscribes to a user's measurement history. Deliberately does NOT
 * fall back to demo data on a genuinely empty Firestore result — that's a
 * real state the UI must show a friendly empty state for, not paper over
 * with fake numbers. The one exception is demo mode (Firebase not
 * configured at all), where there is no Firestore to be empty against, so
 * bundled sample measurements are shown instead so charts are demoable.
 */
export function useMeasurements(userId: string | undefined): UseMeasurementsResult {
  const [measurements, setMeasurements] = useState<Measurement[]>([])
  const [isFetching, setIsFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return

    if (!isFirebaseConfigured) {
      setMeasurements(MOCK_MEASUREMENTS)
      setIsFetching(false)
      return
    }

    setIsFetching(true)
    setError(null)
    const unsubscribe = subscribeToMeasurements(
      userId,
      (result) => {
        setMeasurements(result)
        setIsFetching(false)
      },
      (err) => {
        setError(err.message)
        setIsFetching(false)
      },
    )
    return unsubscribe
  }, [userId])

  return { measurements, loading: userId ? isFetching : false, error }
}
