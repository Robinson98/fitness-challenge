import { formatDate } from '../utils/formatDate'
import { ProgressBar } from './ProgressBar'
import type { ChallengeProgress } from '../utils/challengeProgress'
import type { Challenge } from '../types'

interface ChallengeProgressCardProps {
  challenge: Challenge
  progress: ChallengeProgress
}

/** Home page's top section — name, "Day X / N", days remaining, percent
 *  complete, and the challenge's start/end dates. Every number here comes
 *  from challengeProgress.ts's getChallengeProgress(), derived from the
 *  challenge's own startDate/durationDays — nothing is hard-coded.
 *
 *  Before the challenge's startDate, `progress.hasStarted` is false — a
 *  "Day 1 / N, 0% complete" card would be actively misleading then (the
 *  challenge hasn't actually started), so this swaps in a "coming soon"
 *  variant instead, using `progress.daysUntilStart` (same
 *  getChallengeProgress() call, no separate date math here). */
export function ChallengeProgressCard({ challenge, progress }: ChallengeProgressCardProps) {
  return (
    <section className="rounded-2xl bg-emerald-600 p-5 text-white shadow-sm">
      <p className="text-sm font-medium text-emerald-100">{challenge.name}</p>

      {progress.hasStarted ? (
        <>
          <h2 className="mt-1 text-3xl font-bold">
            Day {progress.currentDay} / {challenge.durationDays}
          </h2>
          <p className="mt-1 text-sm text-emerald-50">{progress.daysRemaining} days remaining</p>

          <div className="mt-3">
            <ProgressBar percent={progress.percentComplete} colorClassName="bg-white" />
          </div>
          <p className="mt-1.5 text-right text-xs text-emerald-100">
            {Math.round(progress.percentComplete)}% complete
          </p>
        </>
      ) : (
        <>
          <h2 className="mt-1 text-2xl font-bold">🚀 Challenge coming soon!</h2>
          <p className="mt-1 text-sm text-emerald-50">
            Will start in {progress.daysUntilStart} day{progress.daysUntilStart === 1 ? '' : 's'}
          </p>
        </>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-white/20 pt-3 text-xs text-emerald-50">
        <span>Starts {formatDate(challenge.startDate)}</span>
        <span>Ends {formatDate(challenge.endDate)}</span>
      </div>
    </section>
  )
}
