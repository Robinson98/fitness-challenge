import { useEffect, useState } from 'react'
import { subscribeToTeam } from '../services/teamService'
import type { Team } from '../types'

export interface UseTeamResult {
  team: Team | null
  loading: boolean
  error: string | null
}

/**
 * Live-subscribes to the current user's team doc. No demo-mode mock
 * fallback (unlike useUserProfile/useParticipant/useChallenge) — the
 * bundled demo user has no teamId, so this is naturally never called with a
 * real id in demo mode; there's nothing to fall back to.
 */
export function useTeam(teamId: string | undefined): UseTeamResult {
  const [team, setTeam] = useState<Team | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Which teamId `team` actually reflects (see useTeamScore's fetchedKey for
  // the full rationale). teamId itself starts undefined and often becomes
  // real only after useUserProfile resolves, mid-lifecycle of whatever
  // rendered this hook — a flag toggled only inside the effect would read
  // stale (not-loading) for the one render where teamId first becomes
  // defined, since the effect for the new id hasn't run yet.
  const [fetchedFor, setFetchedFor] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (!teamId) {
      setTeam(null)
      setError(null)
      setFetchedFor(teamId)
      return
    }

    setError(null)
    const unsubscribe = subscribeToTeam(
      teamId,
      (result) => {
        setTeam(result)
        setFetchedFor(teamId)
      },
      (err) => {
        setError(err.message)
        setFetchedFor(teamId)
      },
    )
    return unsubscribe
  }, [teamId])

  return { team, loading: fetchedFor !== teamId, error }
}
