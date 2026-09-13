import { getAllMissionCompletionsForChallenge } from './missionService'
import { getAllTeamsForChallenge } from './teamService'
import { getAllUsersForChallenge } from './userService'
import { toDateKey } from '../utils/formatDate'
import { findQualifyingParticipants, toDayCompletions } from '../utils/missionShortlist'
import type { AppUser, Challenge, MissionShortlistEntry, Team } from '../types'

/**
 * Builds the Daily Mission Shortlist for a challenge: every participant who
 * completed the Daily Mission on EVERY day from 1 to `requiredDays` — see
 * utils/missionShortlist.ts's findQualifyingParticipants for why that's not
 * the same as "at least `requiredDays` completions".
 *
 * There's no separate shortlist collection — this is computed fresh every
 * call from missionCompletions/teams/users (one query each, the same
 * getAllXForChallenge pattern leaderboardService.ts already uses), the same
 * "derive it live, don't cache it" philosophy as the Home page's
 * leaderboards. All three source collections are already globally readable
 * by any signed-in user (see firestore.rules), which already covers an
 * admin — this feature needed no rules changes at all.
 */
export async function getMissionShortlist(
  challenge: Pick<Challenge, 'id' | 'startDate'>,
  requiredDays: number,
): Promise<MissionShortlistEntry[]> {
  const [completions, teams, users] = await Promise.all([
    getAllMissionCompletionsForChallenge(challenge.id),
    getAllTeamsForChallenge(challenge.id),
    getAllUsersForChallenge(challenge.id),
  ])

  const challengeStartDateKey = toDateKey(challenge.startDate)
  const dayCompletions = toDayCompletions(completions, challengeStartDateKey)
  const qualifiers = findQualifyingParticipants(dayCompletions, requiredDays)

  const usersById = new Map<string, AppUser>(users.map((user) => [user.id, user]))
  const teamsById = new Map<string, Team>(teams.map((team) => [team.id, team]))

  return qualifiers.map((qualifier) => ({
    userId: qualifier.userId,
    participantName: usersById.get(qualifier.userId)?.name || 'Unnamed Participant',
    teamId: qualifier.teamId,
    teamName: qualifier.teamId ? teamsById.get(qualifier.teamId)?.name || 'Unnamed Team' : 'No Team',
    completedDays: qualifier.completedDays,
    requiredDays,
    completionRate: Math.round((qualifier.completedDays / requiredDays) * 100),
    qualified: true,
  }))
}
