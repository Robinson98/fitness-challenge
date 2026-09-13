import type { Challenge } from '../types'

export interface ChallengeProgress {
  /** 1-indexed current day, clamped to [1, durationDays]. */
  currentDay: number
  daysRemaining: number
  /** 0-100 */
  percentComplete: number
  hasStarted: boolean
  hasEnded: boolean
  /** Days from now until the challenge's startDate — 0 once hasStarted is
   *  true (check that flag, not this being non-zero, to decide which one
   *  to show). Lets a "coming soon" state show "starts in N days" instead
   *  of a Day 1 / 0%-complete card that hasn't actually started yet. */
  daysUntilStart: number
}

/**
 * Derives where the challenge stands "today" from its start date and
 * duration. Never hard-code day/percentage math in a component — call this
 * instead so Home and My Progress stay consistent.
 */
export function getChallengeProgress(
  challenge: Pick<Challenge, 'startDate' | 'durationDays'>,
  now: number = Date.now(),
): ChallengeProgress {
  const { startDate, durationDays } = challenge
  const msPerDay = 24 * 60 * 60 * 1000
  const daysSinceStart = Math.floor((now - startDate) / msPerDay) + 1

  const hasStarted = daysSinceStart >= 1
  const hasEnded = daysSinceStart > durationDays

  const currentDay = Math.min(Math.max(daysSinceStart, 1), durationDays)
  const daysRemaining = Math.max(durationDays - currentDay, 0)
  const percentComplete = Math.min(
    Math.max((currentDay / durationDays) * 100, 0),
    100,
  )
  const daysUntilStart = hasStarted ? 0 : Math.max(1 - daysSinceStart, 0)

  return { currentDay, daysRemaining, percentComplete, hasStarted, hasEnded, daysUntilStart }
}
