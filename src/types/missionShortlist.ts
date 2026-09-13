/**
 * One row of a Daily Mission Shortlist (Admin > Daily Mission Shortlist) —
 * a participant who completed the Daily Mission on every day from 1 to
 * `requiredDays`. There's no Firestore collection for this: it's computed
 * fresh on demand from missionCompletions (see
 * services/missionShortlistService.ts and utils/missionShortlist.ts), the
 * same "no separate cache, derive it live" approach as the Home page's
 * leaderboards. Every entry that reaches the UI/export already qualified —
 * `qualified` is always true in practice today, kept as an explicit field
 * (rather than the caller just assuming it) so the UI/export code reads the
 * same way it would if a future "show near-misses too" mode ever included
 * non-qualifying rows.
 */
export interface MissionShortlistEntry {
  userId: string
  participantName: string
  teamId: string | null
  teamName: string
  completedDays: number
  requiredDays: number
  /** 0-100, rounded. */
  completionRate: number
  qualified: boolean
}
