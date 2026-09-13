import { useEffect, useState } from 'react'
import { subscribeToUpcomingEvents } from '../services/eventService'
import { isFirebaseConfigured } from '../firebase/config'
import { MOCK_UPCOMING_EVENTS } from '../data/mockData'
import type { Event } from '../types'

export interface UseUpcomingEventsResult {
  events: Event[]
  loading: boolean
  error: string | null
}

/**
 * Live-subscribes to the Home page's Upcoming Events list. Unlike
 * useChallenge/useTeam/etc. there's no id/key this depends on — it's the
 * same query for every viewer — so a plain loading flag toggled inside the
 * effect is enough; there's no "key becomes available asynchronously
 * mid-lifecycle" staleness class of bug possible here (see those hooks'
 * `fetchedFor` comments for what that bug looks like when it does apply).
 */
export function useUpcomingEvents(): UseUpcomingEventsResult {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setEvents(MOCK_UPCOMING_EVENTS)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    const unsubscribe = subscribeToUpcomingEvents(
      (result) => {
        setEvents(result)
        setLoading(false)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      },
    )
    return unsubscribe
  }, [])

  return { events, loading, error }
}
