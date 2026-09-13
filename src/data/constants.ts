/**
 * V1 runs a single shared challenge, so every participant is pinned to this
 * id at registration. Multiple concurrent challenges are a post-V1 concern.
 */
// export const DEFAULT_CHALLENGE_ID = 'challenge-60day-v1'
export const DEFAULT_CHALLENGE_ID = 'mega-challenge-150926'

/**
 * Weekly weigh-out timeline a participant can add a result against.
 * Week 0 (the starting baseline) is captured once at registration — see
 * createParticipant() — and is never logged through this flow.
 */
export const MEASUREMENT_WEEKS = [1, 2, 3, 4, 5, 6, 7, 8] as const

export type MeasurementWeek = (typeof MEASUREMENT_WEEKS)[number]

export interface DailyMissionExercise {
  label: string
  icon: string
  /** Tailwind classes for the icon badge's background+text color, light and
   *  dark variants together — one per exercise purely so the Mission List
   *  cards (Missions.tsx) don't all look identical. */
  colorClassName: string
}

/**
 * The exercises that make up each day's mission — purely reference copy
 * shown on the Mission page (see Missions.tsx). There's no per-exercise
 * tracking in Firestore: a mission is still just one photo proof per day
 * (missionCompletions/{userId}_{missionDate}), so this list isn't read or
 * written anywhere else.
 */
export const DAILY_MISSION_EXERCISES: DailyMissionExercise[] = [
  {
    label: 'Push-Up',
    icon: '💪',
    colorClassName: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  },
  {
    label: 'Crunch',
    icon: '🔥',
    colorClassName: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  },
  {
    label: 'Squat',
    icon: '🦵',
    colorClassName: 'bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400',
  },
  {
    label: 'Running',
    icon: '🏃',
    colorClassName: 'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
  },
]

/**
 * The weekend's mission — a single steps-based target instead of the
 * weekday exercise list, shown by Missions.tsx on Saturday/Sunday (see
 * isWeekend() in utils/formatDate.ts). Same reference-copy-only status as
 * DAILY_MISSION_EXERCISES: purely display, still just one photo proof per
 * day either way.
 */
export const WEEKEND_MISSION_EXERCISE: DailyMissionExercise = {
  label: '10,000 Steps',
  icon: '🚶',
  colorClassName: 'bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400',
}
