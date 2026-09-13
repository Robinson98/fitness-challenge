import { useEffect, useMemo, useState } from 'react'
import { subscribeToMissionCompletions } from '../services/missionService'
import { isFirebaseConfigured } from '../firebase/config'
import { MOCK_MISSION_COMPLETIONS } from '../data/mockData'
import type { MissionCompletion } from '../types'

export interface UseMissionCalendarResult {
  completions: MissionCompletion[]
  /** missionDate (yyyy-mm-dd) -> completion, for O(1) calendar-cell lookups. */
  completionsByDate: Map<string, MissionCompletion>
  loading: boolean
  error: string | null
}

/**
 * Live-subscribes to a user's full mission-completion history for rendering
 * a calendar — deliberately does NOT fall back to demo data on a genuinely
 * empty Firestore result (a real empty history should render an empty
 * calendar, not fake check-ins), except in demo mode, where Firebase isn't
 * configured at all.
 */
export function useMissionCalendar(userId: string | undefined): UseMissionCalendarResult {
  const [completions, setCompletions] = useState<MissionCompletion[]>([])
  const [isFetching, setIsFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return

    if (!isFirebaseConfigured) {
      setCompletions(MOCK_MISSION_COMPLETIONS)
      setIsFetching(false)
      return
    }

    setIsFetching(true)
    setError(null)
    const unsubscribe = subscribeToMissionCompletions(
      userId,
      (result) => {
        setCompletions(result)
        setIsFetching(false)
      },
      (err) => {
        setError(err.message)
        setIsFetching(false)
      },
    )
    return unsubscribe
  }, [userId])

  const completionsByDate = useMemo(
    () => new Map(completions.map((c) => [c.missionDate, c])),
    [completions],
  )

  return { completions, completionsByDate, loading: userId ? isFetching : false, error }
}
