import { useCallback, useEffect, useState } from 'react'
import { getParticipantLeaderboards, getTeamLeaderboard } from '../services/leaderboardService'
import { isFirebaseConfigured } from '../firebase/config'
import {
  MOCK_FAT_LOSS_LEADERBOARD,
  MOCK_MUSCLE_GAIN_LEADERBOARD,
  MOCK_TEAM_LEADERBOARD,
} from '../data/mockData'
import type { LeaderboardEntry } from '../types'

export interface LeaderboardState {
  entries: LeaderboardEntry[]
  loading: boolean
  error: string | null
}

export interface UseLeaderboardsResult {
  team: LeaderboardState
  fatLoss: LeaderboardState
  muscleGain: LeaderboardState
  /** Re-runs all three fetches. */
  refresh: () => void
}

const INITIAL_STATE: LeaderboardState = { entries: [], loading: true, error: null }

/**
 * Fetches all three Home-page leaderboards once per call (on mount, or a
 * manual refresh()) rather than via a live onSnapshot subscription. This
 * isn't just a performance choice — the Team leaderboard runs Firestore
 * count() aggregation queries (getCountFromServer, see
 * leaderboardService.ts), and aggregation queries are one-time reads only;
 * there is no real-time listener variant of them at all. Snapshotting the
 * other two the same way keeps all three leaderboards' behavior consistent
 * (a "Refresh" affordance in the UI, not automatic live updates).
 */
export function useLeaderboards(challengeId: string | undefined): UseLeaderboardsResult {
  const [team, setTeam] = useState<LeaderboardState>(INITIAL_STATE)
  const [fatLoss, setFatLoss] = useState<LeaderboardState>(INITIAL_STATE)
  const [muscleGain, setMuscleGain] = useState<LeaderboardState>(INITIAL_STATE)

  const refresh = useCallback(() => {
    if (!challengeId) return

    if (!isFirebaseConfigured) {
      setTeam({ entries: MOCK_TEAM_LEADERBOARD, loading: false, error: null })
      setFatLoss({ entries: MOCK_FAT_LOSS_LEADERBOARD, loading: false, error: null })
      setMuscleGain({ entries: MOCK_MUSCLE_GAIN_LEADERBOARD, loading: false, error: null })
      return
    }

    setTeam((prev) => ({ ...prev, loading: true, error: null }))
    getTeamLeaderboard(challengeId)
      .then((entries) => setTeam({ entries, loading: false, error: null }))
      .catch((err: unknown) =>
        setTeam({
          entries: [],
          loading: false,
          error: err instanceof Error ? err.message : 'Could not load the team leaderboard.',
        }),
      )

    setFatLoss((prev) => ({ ...prev, loading: true, error: null }))
    setMuscleGain((prev) => ({ ...prev, loading: true, error: null }))
    getParticipantLeaderboards(challengeId)
      .then(({ fatLoss: fatLossEntries, muscleGain: muscleGainEntries }) => {
        setFatLoss({ entries: fatLossEntries, loading: false, error: null })
        setMuscleGain({ entries: muscleGainEntries, loading: false, error: null })
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Could not load the leaderboard.'
        setFatLoss({ entries: [], loading: false, error: message })
        setMuscleGain({ entries: [], loading: false, error: message })
      })
  }, [challengeId])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { team, fatLoss, muscleGain, refresh }
}
