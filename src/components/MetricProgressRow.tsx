import { getGoalProgress } from '../utils/goalProgress'
import { ProgressBar } from './ProgressBar'

interface MetricProgressRowProps {
  label: string
  unit: string
  start: number
  current: number
  target: number
}

/** "Starting → Current → Goal" card used on both Home and My Progress. */
export function MetricProgressRow({
  label,
  unit,
  start,
  current,
  target,
}: MetricProgressRowProps) {
  const { percentComplete, remaining, isGoalMet } = getGoalProgress(start, current, target)

  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {label}
        </span>
        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {Math.round(percentComplete)}%
        </span>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-slate-500 dark:text-slate-400">
        <span>
          {start.toFixed(1)}
          {unit}
        </span>
        <span aria-hidden="true">→</span>
        <span className="text-base font-semibold text-slate-900 dark:text-slate-50">
          {current.toFixed(1)}
          {unit}
        </span>
        <span aria-hidden="true">→</span>
        <span>
          {target.toFixed(1)}
          {unit}
        </span>
      </div>

      <div className="mt-2.5">
        <ProgressBar percent={percentComplete} />
      </div>

      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
        {isGoalMet ? 'Goal reached! 🎉' : `${remaining.toFixed(1)}${unit} remaining`}
      </p>
    </div>
  )
}
