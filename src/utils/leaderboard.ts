import type { LeaderboardEntry } from '../types'

/**
 * fatLossPercentage = startingBodyFat - latestBodyFat — positive means body
 * fat went down (good), negative means it went up.
 */
export function calculateFatLossPercentage(startingBodyFat: number, latestBodyFat: number): number {
  return startingBodyFat - latestBodyFat
}

/**
 * muscleGain = latestMuscleMass - startingMuscleMass, in kg — positive means
 * muscle mass went up (good).
 */
export function calculateMuscleGain(startingMuscleMass: number, latestMuscleMass: number): number {
  return latestMuscleMass - startingMuscleMass
}

/** Every leaderboard on the Home page ranks highest-value-first. */
export function rankEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => b.value - a.value)
}

/** 1-indexed rank of `id` within a list already sorted by rankEntries(), or
 *  null if it isn't present at all (e.g. a participant with no check-ins
 *  yet never enters the fat-loss/muscle-gain leaderboards). */
export function findRank(rankedEntries: LeaderboardEntry[], id: string): number | null {
  const index = rankedEntries.findIndex((entry) => entry.id === id)
  return index === -1 ? null : index + 1
}
