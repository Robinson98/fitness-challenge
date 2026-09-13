import { useEffect, useMemo, useState } from 'react'
import { subscribeToMissionCompletionsForUsers } from '../services/missionService'
import { calculateMemberXP, calculateTeamXP } from '../utils/teamScore'
import { toDateKey } from '../utils/formatDate'
import type { MissionCompletion } from '../types'

export interface MemberScore {
  userId: string
  completedCount: number
  xp: number
  completedToday: boolean
}

export interface UseTeamScoreResult {
  /** userId -> that member's score. */
  memberScores: Map<string, MemberScore>
  teamXP: number
  loading: boolean
  error: string | null
}

/**
 * Computes every member's XP and the team's total XP live from
 * missionCompletions — see src/utils/teamScore.ts. There is no stored XP or
 * team-score field anywhere; this hook (and the firestore.rules change that
 * lets a participant read a teammate's completions, not just their own) are
 * the entire "Team Score" feature — nothing for a participant to edit
 * directly because nothing is ever written.
 */
export function useTeamScore(
  memberIds: string[],
  challengeId: string | undefined,
): UseTeamScoreResult {
  const [completions, setCompletions] = useState<MissionCompletion[]>([])
  const [error, setError] = useState<string | null>(null)

  // memberIds is typically a fresh array every render (mapped off the live
  // member list) — key on its sorted contents instead of identity so the
  // subscription doesn't tear down and re-fire every render.
  const memberIdsKey = [...memberIds].sort().join(',')

  // Which memberIdsKey `completions` actually reflects. `null` (never a real
  // key, even an empty one is '') means "nothing fetched yet". Deriving
  // `loading` by comparing this to the CURRENT memberIdsKey — rather than a
  // separate isFetching flag toggled only inside the effect — is what makes
  // it correct on the very render where memberIds changes: memberIds
  // resolves asynchronously (useTeamMembers loads after mount), so on that
  // render the effect for the new key hasn't run yet; a flag-based loading
  // state would still read stale (not-loading) for one frame, showing
  // scores computed from the OLD member set. A key comparison has no such
  // lag — it's correct as soon as memberIdsKey itself changes.
  const [fetchedKey, setFetchedKey] = useState<string | null>(null)

  useEffect(() => {
    const ids = memberIdsKey ? memberIdsKey.split(',') : []
    if (ids.length === 0) {
      setCompletions([])
      setError(null)
      setFetchedKey(memberIdsKey)
      return
    }

    setError(null)
    const unsubscribe = subscribeToMissionCompletionsForUsers(
      ids,
      (result) => {
        setCompletions(result)
        setFetchedKey(memberIdsKey)
      },
      (err) => {
        setError(err.message)
        setFetchedKey(memberIdsKey)
      },
    )
    return unsubscribe
  }, [memberIdsKey])

  const todayKey = toDateKey()

  const memberScores = useMemo(() => {
    const relevant = challengeId
      ? completions.filter((c) => c.challengeId === challengeId)
      : completions

    const scores = new Map<string, MemberScore>()
    for (const userId of memberIdsKey ? memberIdsKey.split(',') : []) {
      const ownCompletions = relevant.filter((c) => c.userId === userId)
      scores.set(userId, {
        userId,
        completedCount: ownCompletions.length,
        xp: calculateMemberXP(ownCompletions.length),
        completedToday: ownCompletions.some((c) => c.missionDate === todayKey),
      })
    }
    return scores
  }, [completions, memberIdsKey, challengeId, todayKey])

  const teamXP = calculateTeamXP(Array.from(memberScores.values()).map((m) => m.xp))

  return {
    memberScores,
    teamXP,
    loading: fetchedKey !== memberIdsKey,
    error,
  }
}
