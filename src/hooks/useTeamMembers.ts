import { useEffect, useState } from 'react'
import { subscribeToTeamMembers } from '../services/teamService'
import type { TeamMember } from '../types'

export interface UseTeamMembersResult {
  members: TeamMember[]
  loading: boolean
  error: string | null
}

/** Live-subscribes to a team's member roster. See useTeam for why there's
 *  no demo-mode fallback, and for the fetchedFor/loading pattern below (the
 *  same reasoning applies: teamId typically becomes defined only after
 *  useUserProfile resolves, mid-lifecycle). */
export function useTeamMembers(teamId: string | undefined): UseTeamMembersResult {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [error, setError] = useState<string | null>(null)
  const [fetchedFor, setFetchedFor] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (!teamId) {
      setMembers([])
      setError(null)
      setFetchedFor(teamId)
      return
    }

    setError(null)
    const unsubscribe = subscribeToTeamMembers(
      teamId,
      (result) => {
        setMembers(result)
        setFetchedFor(teamId)
      },
      (err) => {
        setError(err.message)
        setFetchedFor(teamId)
      },
    )
    return unsubscribe
  }, [teamId])

  return { members, loading: fetchedFor !== teamId, error }
}
