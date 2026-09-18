import { getAllTeamsForChallenge, getTeamMembers } from './teamService'
import { getAllParticipantsForChallenge } from './participantService'
import { getAllMeasurementsForChallenge } from './measurementService'
import { getAllMissionCompletionsForChallenge } from './missionService'
import { calculateFatLossPercentage, calculateMuscleGain, rankEntries } from '../utils/leaderboard'
import { XP_PER_MISSION } from '../utils/teamScore'
import { toDateKey } from '../utils/formatDate'
import type { LeaderboardEntry, Measurement } from '../types'

/**
 * Team XP leaderboard: completions are tallied per userId first, then those
 * per-user counts are summed into each user's team using a userId -> teamId
 * map built from every team's `members` subcollection (one fetch per team,
 * via getTeamMembers) — NOT the `teamId` denormalized onto missionCompletions
 * docs, which exists for leaderboardService's other reads/writes but isn't
 * needed for this grouping now that `members` is globally readable (see
 * firestore.rules — this required widening its read rule beyond
 * isMemberOfTeam()/isAdmin(), the same "rank everyone" trade-off already made
 * for participants/measurements/missionCompletions; member docs only carry
 * name/photo/role/joinedAt, nothing as sensitive as a users/{uid} doc).
 *
 * This fetches every completion doc for the challenge in one query
 * (getAllMissionCompletionsForChallenge, globally readable — same
 * getAllXForChallenge pattern as missionShortlistService.ts), plus one
 * members-subcollection read per team, rather than the old one count()
 * aggregation read per team — trading the old "single read regardless of
 * size" cost for several reads that download full documents.
 */
export async function getTeamLeaderboard(challengeId: string): Promise<LeaderboardEntry[]> {
  const [teams, completions] = await Promise.all([
    getAllTeamsForChallenge(challengeId),
    getAllMissionCompletionsForChallenge(challengeId),
  ])

  const membersByTeam = await Promise.all(teams.map((team) => getTeamMembers(team.id)))

  const teamIdByUser = new Map<string, string>()
  teams.forEach((team, i) => {
    for (const member of membersByTeam[i]) {
      teamIdByUser.set(member.userId, team.id)
    }
  })

  const completionCountByUser = new Map<string, number>()
  for (const completion of completions) {
    completionCountByUser.set(
      completion.userId,
      (completionCountByUser.get(completion.userId) ?? 0) + 1,
    )
  }

  const completionCountByTeam = new Map<string, number>()
  for (const [userId, count] of completionCountByUser) {
    const teamId = teamIdByUser.get(userId)
    if (!teamId) continue
    completionCountByTeam.set(teamId, (completionCountByTeam.get(teamId) ?? 0) + count)
  }

  // Tie-break for equal-XP teams: within the last 3 days (today, yesterday,
  // two days ago), whichever team had a member complete a mission most
  // recently, EARLIER wins — i.e. compare each tied team's latest completedAt
  // in that window and sort those ascending. A team with no completions in
  // the window has no such timestamp and sorts after every tied team that
  // does (treated as +Infinity), since it hasn't shown any recent activity.
  const ONE_DAY_MS = 24 * 60 * 60 * 1000
  const recentDateKeys = new Set(
    [0, 1, 2].map((daysAgo) => toDateKey(Date.now() - daysAgo * ONE_DAY_MS)),
  )
  const latestRecentCompletedAtByTeam = new Map<string, number>()
  for (const completion of completions) {
    if (!recentDateKeys.has(completion.missionDate)) continue
    const teamId = teamIdByUser.get(completion.userId)
    if (!teamId) continue
    const current = latestRecentCompletedAtByTeam.get(teamId)
    if (current === undefined || completion.completedAt > current) {
      latestRecentCompletedAtByTeam.set(teamId, completion.completedAt)
    }
  }

  const entries: LeaderboardEntry[] = teams.map((team) => ({
    id: team.id,
    name: team.name || 'Unnamed Team',
    profileImageUrl: null,
    value: (completionCountByTeam.get(team.id) ?? 0) * XP_PER_MISSION,
  }))

  return entries.sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value
    const aLatest = latestRecentCompletedAtByTeam.get(a.id) ?? Infinity
    const bLatest = latestRecentCompletedAtByTeam.get(b.id) ?? Infinity
    return aLatest - bLatest
  })
}

/** The measurement with the highest `week` for each userId — "latest" isn't
 *  necessarily the query's natural order (getAllMeasurementsForChallenge
 *  has no orderBy), so this has to be found explicitly per participant. */
function latestMeasurementByUser(measurements: Measurement[]): Map<string, Measurement> {
  const latest = new Map<string, Measurement>()
  for (const measurement of measurements) {
    const current = latest.get(measurement.userId)
    if (!current || measurement.week > current.week) {
      latest.set(measurement.userId, measurement)
    }
  }
  return latest
}

/**
 * Fat Loss % and Muscle Gain leaderboards share the same underlying data —
 * every participant's starting values, their latest measurement, and their
 * display name — so they're computed together from one participants fetch +
 * one measurements fetch, rather than duplicating queries per leaderboard.
 * A participant with no measurements yet simply doesn't appear in either
 * list (there's nothing to rank them by).
 *
 * Name comes from participants/{userId}.name, NOT users/{userId}: users is
 * owner+admin-only (see firestore.rules) — it carries email/age/height/
 * gender, which must never be exposed to other participants, and Firestore
 * rules can't expose just one field of a document. `name` is the one field
 * denormalized onto participants specifically so leaderboards can show SOME
 * display name without opening up the rest of users/{userId} — see the
 * Participant type's doc comment. No profileImageUrl here either: nothing
 * in this leaderboard UI renders an avatar, so there's nothing to source.
 */
export async function getParticipantLeaderboards(
  challengeId: string,
): Promise<{ fatLoss: LeaderboardEntry[]; muscleGain: LeaderboardEntry[] }> {
  const [participants, measurements] = await Promise.all([
    getAllParticipantsForChallenge(challengeId),
    getAllMeasurementsForChallenge(challengeId),
  ])

  const latestByUser = latestMeasurementByUser(measurements)

  const fatLoss: LeaderboardEntry[] = []
  const muscleGain: LeaderboardEntry[] = []

  for (const participant of participants) {
    const latest = latestByUser.get(participant.userId)
    if (!latest) continue

    const name = participant.name || 'Unnamed Participant'

    fatLoss.push({
      id: participant.userId,
      name,
      profileImageUrl: null,
      value: calculateFatLossPercentage(participant.startingBodyFat, latest.bodyFat),
    })
    muscleGain.push({
      id: participant.userId,
      name,
      profileImageUrl: null,
      value: calculateMuscleGain(participant.startingMuscleMass, latest.muscleMass),
    })
  }

  return { fatLoss: rankEntries(fatLoss), muscleGain: rankEntries(muscleGain) }
}
