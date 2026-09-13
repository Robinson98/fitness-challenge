import { useChallenge, type UseChallengeResult } from './useChallenge'
import { getChallengeProgress, type ChallengeProgress } from '../utils/challengeProgress'
import type { Challenge } from '../types'

export interface UseChallengeProgressResult {
  challenge: Challenge | null
  /** null until the challenge itself has loaded — see challengeProgress.ts
   *  for how currentDay/daysRemaining/percentComplete are derived from the
   *  challenge's own startDate/durationDays (never hard-coded). */
  progress: ChallengeProgress | null
  loading: boolean
  error: string | null
}

/**
 * Thin wrapper around useChallenge() that also derives the day-by-day
 * progress (via challengeProgress.ts, already used elsewhere in the app —
 * this doesn't re-implement that math). Exists as its own hook mainly so
 * Home.tsx doesn't need to import both useChallenge and getChallengeProgress
 * itself and remember to recompute progress on every render.
 */
export function useChallengeProgress(challengeId: string | undefined): UseChallengeProgressResult {
  const { challenge, loading, error }: UseChallengeResult = useChallenge(challengeId)
  const progress = challenge ? getChallengeProgress(challenge) : null
  return { challenge, progress, loading, error }
}
