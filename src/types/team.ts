/**
 * teams/{teamId} — a group of up to 4 participants racing together. Team
 * score is deliberately NOT a field here — see the Team Score note in
 * teamService.ts for why it's always computed live from missionCompletions
 * instead of stored (so there's simply nothing for a participant to tamper
 * with).
 */
export interface Team {
  id: string
  name: string
  challengeId: string
  /** uid of the participant who created the team. Immutable — see firestore.rules. */
  captainId: string
  /** Short code other participants enter to join — see joinTeamByInviteCode(). */
  inviteCode: string
  /** Denormalized count of docs in the members subcollection, maintained by
   *  createTeam()/joinTeamByInviteCode() and validated (not fully tamper-
   *  proof — see firestore.rules) rather than derived from a live query on
   *  every read. */
  memberCount: number
  createdAt: number
  updatedAt: number
}

export type NewTeam = Omit<Team, 'id' | 'createdAt' | 'updatedAt'>

/** teams/{teamId}/members/{userId} */
export interface TeamMember {
  userId: string
  name: string
  profileImageUrl: string | null
  role: 'captain' | 'member'
  joinedAt: number
}
