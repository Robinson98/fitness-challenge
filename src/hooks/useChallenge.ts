import { useEffect, useState } from 'react'
import { subscribeToChallenge } from '../services/challengeService'
import { isFirebaseConfigured } from '../firebase/config'
import { MOCK_CHALLENGE } from '../data/mockData'
import type { Challenge } from '../types'

export interface UseChallengeResult {
  challenge: Challenge | null
  loading: boolean
  error: string | null
}

/**
 * Same live-Firestore-with-demo-fallback pattern as {@link useUserProfile}.
 * Derives `loading` from comparing `challengeId` against the id the current
 * `challenge` was actually fetched for (`fetchedFor`), rather than a flag
 * toggled only inside the effect — challengeId typically becomes defined
 * only after useUserProfile resolves, mid-lifecycle of whatever rendered
 * this hook, and a flag-based loading state reads stale (not-loading) for
 * the one render where that happens, since the effect for the new id hasn't
 * run yet. See useTeam/useTeamMembers/useTeamScore for the same pattern and
 * the bug it was written to fix.
 */
export function useChallenge(challengeId: string | undefined): UseChallengeResult {
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fetchedFor, setFetchedFor] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (!challengeId) {
      setChallenge(null)
      setError(null)
      setFetchedFor(challengeId)
      return
    }

    if (!isFirebaseConfigured) {
      setChallenge(MOCK_CHALLENGE)
      setFetchedFor(challengeId)
      return
    }

    setError(null)
    const unsubscribe = subscribeToChallenge(
      challengeId,
      (result) => {
        setChallenge(result ?? MOCK_CHALLENGE)
        setFetchedFor(challengeId)
      },
      (err) => {
        setError(err.message)
        setFetchedFor(challengeId)
      },
    )
    return unsubscribe
  }, [challengeId])

  return { challenge, loading: fetchedFor !== challengeId, error }
}
