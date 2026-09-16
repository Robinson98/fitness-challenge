import type {
  Challenge,
  Event,
  LeaderboardEntry,
  MissionCompletion,
  Measurement,
  Participant,
  AppUser,
} from '../types'
import { DEFAULT_CHALLENGE_ID } from './constants'
import { toDateKey } from '../utils/formatDate'
import { calculateFatLossPercentage, calculateMuscleGain, rankEntries } from '../utils/leaderboard'

/**
 * Dev-only sample data so Home/My Progress/My Profile can be built and
 * demoed before Firestore is wired up. Never imported by anything under
 * services/ — those talk to Firestore only.
 */

const DAY_MS = 24 * 60 * 60 * 1000

export const MOCK_CHALLENGE: Challenge = {
  id: DEFAULT_CHALLENGE_ID,
  name: 'Mega Challenge',
  durationDays: 60,
  startDate: Date.now() - 26 * DAY_MS,
  endDate: Date.now() + 34 * DAY_MS,
  status: 'active',
  createdAt: Date.now() - 40 * DAY_MS,
  updatedAt: Date.now() - 40 * DAY_MS,
}

export const MOCK_USER: AppUser = {
  id: 'demo-user-jason-tan',
  uid: 'demo-user-jason-tan',
  name: 'Jason Tan',
  email: 'jason.tan@example.com',
  gender: 'male',
  age: 34,
  height: 175,
  profileImageUrl: null,
  challengeId: MOCK_CHALLENGE.id,
  teamId: null,
  role: 'participant',
  createdAt: MOCK_CHALLENGE.startDate,
  updatedAt: Date.now(),
}

export const MOCK_PARTICIPANT: Participant = {
  userId: MOCK_USER.id,
  challengeId: MOCK_CHALLENGE.id,
  name: MOCK_USER.name,
  startingWeight: 75.0,
  startingBodyFat: 22,
  startingMuscleMass: 30.0,
  startingVisceralFat: 10,
  targetWeight: 70.0,
  targetBodyFat: 18,
  targetMuscleMass: 32.0,
  targetVisceralFat: 7,
  createdAt: MOCK_CHALLENGE.startDate,
  updatedAt: Date.now(),
}

/** Linear interpolation with a touch of noise so the chart line looks real. */
function lerp(start: number, target: number, t: number, noise: number): number {
  const value = start + (target - start) * t + noise
  return Math.round(value * 10) / 10
}

const WEEKLY_NOISE_WEIGHT = [0, 0.2, -0.1, 0.3, -0.2, 0.1, -0.3, 0.1]
const WEEKLY_NOISE_BODYFAT = [0, 0.1, -0.2, 0.1, 0, -0.1, 0.2, -0.1]
const WEEKLY_NOISE_MUSCLE = [0, -0.1, 0.2, 0, 0.1, -0.1, 0.2, 0.1]
const WEEKLY_NOISE_VISCERAL = [0, 0, -0.2, 0.1, 0, -0.1, 0, 0.1]

export const MOCK_MEASUREMENTS: Measurement[] = Array.from({ length: 4 }, (_, i) => {
  const week = i
  const t = week / 7 // pretend we're 4 of ~7-8 weeks into a 60-day challenge
  return {
    id: `demo-measurement-week-${week}`,
    userId: MOCK_USER.id,
    challengeId: MOCK_CHALLENGE.id,
    week,
    measuredAt: MOCK_CHALLENGE.startDate + week * 7 * DAY_MS,
    weight: lerp(
      MOCK_PARTICIPANT.startingWeight,
      MOCK_PARTICIPANT.targetWeight,
      t,
      WEEKLY_NOISE_WEIGHT[week],
    ),
    bodyFat: lerp(
      MOCK_PARTICIPANT.startingBodyFat,
      MOCK_PARTICIPANT.targetBodyFat,
      t,
      WEEKLY_NOISE_BODYFAT[week],
    ),
    muscleMass: lerp(
      MOCK_PARTICIPANT.startingMuscleMass,
      MOCK_PARTICIPANT.targetMuscleMass,
      t,
      WEEKLY_NOISE_MUSCLE[week],
    ),
    visceralFat: lerp(
      MOCK_PARTICIPANT.startingVisceralFat,
      MOCK_PARTICIPANT.targetVisceralFat,
      t,
      WEEKLY_NOISE_VISCERAL[week],
    ),
    inbodyImageUrl: null,
    inbodyStoragePath: null,
    createdAt: MOCK_CHALLENGE.startDate + week * 7 * DAY_MS,
    updatedAt: MOCK_CHALLENGE.startDate + week * 7 * DAY_MS,
  }
})

/** Inline placeholder "photo" so demo mode never needs a network fetch. */
const MOCK_MISSION_PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">' +
      '<rect width="200" height="200" fill="#d1fae5"/>' +
      '<text x="50%" y="50%" font-size="72" text-anchor="middle" dominant-baseline="central">📸</text>' +
      '</svg>',
  )

/** A short completed streak ending today, so the calendar demoes with some
 *  real-looking check marks without needing Firestore. */
export const MOCK_MISSION_COMPLETIONS: MissionCompletion[] = Array.from({ length: 5 }, (_, i) => {
  const daysAgo = 4 - i
  const completedAt = Date.now() - daysAgo * DAY_MS
  const missionDate = toDateKey(completedAt)
  return {
    id: `${MOCK_USER.id}_${missionDate}`,
    userId: MOCK_USER.id,
    challengeId: MOCK_CHALLENGE.id,
    teamId: MOCK_USER.teamId,
    missionDate,
    completed: true,
    completedAt,
    photoUrl: MOCK_MISSION_PHOTO,
    storagePath: `missionProof/${MOCK_USER.id}/${missionDate}.jpg`,
    createdAt: completedAt,
    updatedAt: completedAt,
  }
})

const MOCK_OTHER_TEAM_NAMES = [
  'Iron Sweatpants',
  'Burpee Believers',
  'Squad Goals',
  'The Kettlebellas',
  'Rise & Grind',
  'Protein & Proud',
  'Stairmaster Society',
  'No Days Off',
  'Cardio Crushers',
  'Team Marathon',
  'The Gains Train',
  'Sweat Equity',
]

/** A demo Team XP leaderboard — the bundled demo user has no team of their
 *  own (MOCK_USER.teamId is null), so there's nothing of theirs to
 *  highlight here; this just needs to look like a real ranking. */
export const MOCK_TEAM_LEADERBOARD: LeaderboardEntry[] = rankEntries(
  MOCK_OTHER_TEAM_NAMES.map((name, i) => ({
    id: `demo-team-${i}`,
    name,
    profileImageUrl: null,
    value: (MOCK_OTHER_TEAM_NAMES.length - i) * 40 + 30,
  })),
)

const MOCK_OTHER_PARTICIPANT_NAMES = [
  'Aisha Rahman',
  'Wei Chen',
  'Priya Nair',
  'Marcus Lee',
  'Sofia Garcia',
  'Daniel Kim',
  'Emma Wilson',
  'Ryan Tan',
  'Nadia Yusof',
  'Chloe Wong',
  'Omar Haddad',
  'Grace Lim',
  'Noah Fischer',
  'Hana Suzuki',
]

const mockLatestMeasurement = MOCK_MEASUREMENTS.at(-1) ?? null

/** Demo fat-loss/muscle-gain leaderboards, seeded so the bundled demo user
 *  (Jason Tan) shows up ranked outside the top 10 — that's the more
 *  interesting UI state to demo (the "highlight if outside Top 10" row). */
function buildMockParticipantLeaderboard(
  formula: (i: number) => number,
  currentUserValue: number,
): LeaderboardEntry[] {
  const others = MOCK_OTHER_PARTICIPANT_NAMES.map((name, i) => ({
    id: `demo-participant-${i}`,
    name,
    profileImageUrl: null,
    value: formula(i),
  }))
  return rankEntries([
    ...others,
    { id: MOCK_USER.id, name: MOCK_USER.name, profileImageUrl: MOCK_USER.profileImageUrl, value: currentUserValue },
  ])
}

export const MOCK_FAT_LOSS_LEADERBOARD: LeaderboardEntry[] = buildMockParticipantLeaderboard(
  (i) => 8 - i * 0.4,
  mockLatestMeasurement
    ? calculateFatLossPercentage(MOCK_PARTICIPANT.startingBodyFat, mockLatestMeasurement.bodyFat)
    : 0,
)

export const MOCK_MUSCLE_GAIN_LEADERBOARD: LeaderboardEntry[] = buildMockParticipantLeaderboard(
  (i) => 5 - i * 0.25,
  mockLatestMeasurement
    ? calculateMuscleGain(MOCK_PARTICIPANT.startingMuscleMass, mockLatestMeasurement.muscleMass)
    : 0,
)

/** Inline placeholder cover image, same "no network fetch in demo mode"
 *  reasoning as MOCK_MISSION_PHOTO above. */
function mockEventImage(emoji: string): string {
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="225">` +
        `<rect width="400" height="225" fill="#d1fae5"/>` +
        `<text x="50%" y="50%" font-size="72" text-anchor="middle" dominant-baseline="central">${emoji}</text>` +
        `</svg>`,
    )
  )
}

export const MOCK_UPCOMING_EVENTS: Event[] = [
  {
    id: 'demo-event-fun-run',
    title: 'Community Fun Run',
    eventDate: Date.now() + 5 * DAY_MS,
    imageUrl: mockEventImage('🏃'),
    imageStoragePath: 'events/demo-event-fun-run/cover.jpg',
    description:
      'Join us for a fun and energetic 5K run with the Mega Challenge community. All paces welcome — water stations along the route and a light breakfast at the finish line.',
    isPublished: true,
    createdAt: Date.now() - 10 * DAY_MS,
  },
  {
    id: 'demo-event-nutrition-workshop',
    title: 'Nutrition Workshop',
    eventDate: Date.now() + 12 * DAY_MS,
    imageUrl: mockEventImage('🥗'),
    imageStoragePath: 'events/demo-event-nutrition-workshop/cover.jpg',
    description: null,
    isPublished: true,
    createdAt: Date.now() - 8 * DAY_MS,
  },
]
