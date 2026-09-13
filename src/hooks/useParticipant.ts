import { useEffect, useState } from 'react'
import { subscribeToParticipant } from '../services/participantService'
import { isFirebaseConfigured } from '../firebase/config'
import { MOCK_PARTICIPANT } from '../data/mockData'
import type { Participant } from '../types'

export interface UseParticipantResult {
  participant: Participant | null
  loading: boolean
  error: string | null
}

/** Same live-Firestore-with-demo-fallback pattern as {@link useUserProfile}. */
export function useParticipant(userId: string | undefined): UseParticipantResult {
  const [participant, setParticipant] = useState<Participant | null>(null)
  const [isFetching, setIsFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return

    if (!isFirebaseConfigured) {
      setParticipant(MOCK_PARTICIPANT)
      setIsFetching(false)
      return
    }

    setIsFetching(true)
    setError(null)
    const unsubscribe = subscribeToParticipant(
      userId,
      (result) => {
        setParticipant(result ?? MOCK_PARTICIPANT)
        setIsFetching(false)
      },
      (err) => {
        setError(err.message)
        setIsFetching(false)
      },
    )
    return unsubscribe
  }, [userId])

  return { participant, loading: userId ? isFetching : false, error }
}
