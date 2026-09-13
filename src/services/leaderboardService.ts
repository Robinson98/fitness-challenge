import { collection, getCountFromServer, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { getAllParticipantsForChallenge } from './participantService'
import { getAllMeasurementsForChallenge } from './measurementService'
import { calculateFatLossPercentage, calculateMuscleGain, rankEntries } from '../utils/leaderboard'
import { XP_PER_MISSION } from '../utils/teamScore'
import type { LeaderboardEntry, Measurement } from '../types'

/**
 * Team XP leaderboard: for every team in the challenge, counts its
 * completed missions with a Firestore **count() aggregation query**
 * (`getCountFromServer`) rather than downloading every missionCompletions
 * document. A full-scale challenge (~300 participants / 4 per team ≈ 75
 * teams, up to ~60 completions each) could mean thousands of completion
 * documents total — an aggregation query is billed as a single read
 * regardless of how many documents it counts, so this scales to the whole
 * challenge without ever downloading completion data (photos included) just
 * to count it. See CLAUDE.md's "performance considerations" note.
 *
 * Filters only by `teamId`, not `teamId` + `challengeId` — V1 has exactly
 * one active challenge, so every completion already belongs to it; adding
 * `challengeId` back in would need a composite index the moment this app
 * supports more than one concurrent challenge.
 */
export async function getTeamLeaderboard(challengeId: string): Promise<LeaderboardEntry[]> {
  const teamsSnap = await getDocs(
    query(collection(db, 'teams'), where('challengeId', '==', challengeId)),
  )

  const entries: LeaderboardEntry[] = await Promise.all(
    teamsSnap.docs.map(async (teamDoc) => {
      const countSnap = await getCountFromServer(
        query(collection(db, 'missionCompletions'), where('teamId', '==', teamDoc.id)),
      )
      return {
        id: teamDoc.id,
        name: (teamDoc.data().name as string | undefined) || 'Unnamed Team',
        profileImageUrl: null,
        value: countSnap.data().count * XP_PER_MISSION,
      }
    }),
  )

  return rankEntries(entries)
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
