/**
 * Team/member XP math. Deliberately pure and derived-only: XP is never
 * stored anywhere — Team.tsx/useTeamScore always recompute it live from
 * missionCompletions, so there's no XP field a participant could tamper
 * with even if they bypassed the UI (see firestore.rules).
 */

export const XP_PER_MISSION = 10

/** A member's XP is just their total completed missions (for this
 *  challenge) times the flat per-mission reward — no streaks/bonuses in V1. */
export function calculateMemberXP(completedMissionCount: number): number {
  return completedMissionCount * XP_PER_MISSION
}

/** Team XP is simply every member's XP added together. */
export function calculateTeamXP(memberXPValues: number[]): number {
  return memberXPValues.reduce((total, xp) => total + xp, 0)
}
