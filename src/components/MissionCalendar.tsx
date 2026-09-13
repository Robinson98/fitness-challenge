import { useState } from 'react'
import { toDateKey } from '../utils/formatDate'
import { ProofPhotoModal } from './ProofPhotoModal'
import type { MissionCompletion } from '../types'

interface MissionCalendarProps {
  /** missionDate (yyyy-mm-dd) -> completion — see useMissionCalendar. */
  completionsByDate: Map<string, MissionCompletion>
  /** Challenge start/end, epoch millis — days outside this range are shown
   *  but disabled (can't be selected), per the challenge-period requirement. */
  challengeStartDate: number
  challengeEndDate: number
}

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

/**
 * Hand-rolled month calendar (no dependency — this app has no date/calendar
 * library) marking which days already have a logged mission. Days outside
 * the challenge period are greyed out and inert; clicking a completed day
 * opens its proof photo.
 */
export function MissionCalendar({
  completionsByDate,
  challengeStartDate,
  challengeEndDate,
}: MissionCalendarProps) {
  const [viewedMonth, setViewedMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState<MissionCompletion | null>(null)
  const todayKey = toDateKey()
  const challengeStartKey = toDateKey(challengeStartDate)
  const challengeEndKey = toDateKey(challengeEndDate)

  const year = viewedMonth.getFullYear()
  const month = viewedMonth.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay() // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells: Array<{ day: number; key: string } | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1
      return { day, key: toDateKey(new Date(year, month, day).getTime()) }
    }),
  ]

  const monthLabel = viewedMonth.toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setViewedMonth(new Date(year, month - 1, 1))}
          aria-label="Previous month"
          className="rounded-lg px-2 py-1 text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900"
        >
          ‹
        </button>
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {monthLabel}
        </span>
        <button
          type="button"
          onClick={() => setViewedMonth(new Date(year, month + 1, 1))}
          aria-label="Next month"
          className="rounded-lg px-2 py-1 text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400 dark:text-slate-500">
        {WEEKDAY_LABELS.map((label, i) => (
          // Weekday initials repeat (S/T appear twice) — index is the only
          // stable key available here.
          <span key={i}>{label}</span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, i) => {
          if (cell === null) return <div key={`blank-${i}`} />

          const completion = completionsByDate.get(cell.key)
          const isOutsideChallenge = cell.key < challengeStartKey || cell.key > challengeEndKey
          const isToday = cell.key === todayKey

          return (
            <button
              key={cell.key}
              type="button"
              title={cell.key}
              disabled={isOutsideChallenge || !completion}
              onClick={() => completion && setSelected(completion)}
              className={`flex aspect-square items-center justify-center rounded-lg text-xs font-medium transition-colors ${
                isOutsideChallenge
                  ? 'text-slate-300 dark:text-slate-700'
                  : completion
                    ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                    : isToday
                      ? 'border border-emerald-500 text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
              } ${completion ? 'cursor-pointer' : 'cursor-default'}`}
            >
              {completion ? '✓' : cell.day}
            </button>
          )
        })}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-block h-3 w-3 rounded bg-emerald-500" aria-hidden="true" />
        Mission completed — tap a day to view its photo
      </p>

      {selected && <ProofPhotoModal completion={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
