import { useState } from 'react'
import { EmptyState } from './EmptyState'
import type { LeaderboardEntry } from '../types'

interface LeaderboardSectionProps {
  title: string
  icon: string
  /** Full ranked list (already sorted highest-value-first — see
   *  rankEntries() in src/utils/leaderboard.ts), NOT pre-sliced to 10 — this
   *  component does its own Top 3 / 4-10 / "outside Top 10" slicing, and
   *  needs the full list to find the current user's/team's real rank. */
  entries: LeaderboardEntry[]
  loading: boolean
  error: string | null
  /** Formats an entry's raw numeric value for display, e.g. "420 XP",
   *  "5.2% lost", "1.8 kg". */
  formatValue: (value: number) => string
  /** The current user's (or their team's) id — gets a highlighted extra row
   *  if it falls outside the Top 10; ignored if it's inside the Top 10
   *  (already visible there). */
  currentId?: string
  /** Label appended to the current user's/team's name, e.g. "You" or "Your Team". */
  highlightLabel?: string
  emptyMessage?: string
}

const MEDALS = ['🥇', '🥈', '🥉']

/**
 * One Top-10 leaderboard: a 3-up podium for ranks 1-3, a compact list for
 * ranks 4-10, and (if the current user/team isn't in the Top 10) one more
 * highlighted row showing their real rank. Reused for all three of the Home
 * page's leaderboards — Team XP, Fat Loss %, Muscle Gain — so they can never
 * visually drift apart.
 */
export function LeaderboardSection({
  title,
  icon,
  entries,
  loading,
  error,
  formatValue,
  currentId,
  highlightLabel = 'You',
  emptyMessage = 'No data yet.',
}: LeaderboardSectionProps) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
        <span aria-hidden="true">{icon}</span> {title}
      </h3>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 dark:border-slate-800">
          <div
            className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500 dark:border-slate-700 dark:border-t-emerald-400"
            role="status"
            aria-label="Loading"
          />
        </div>
      ) : error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
        >
          {error}
        </p>
      ) : entries.length === 0 ? (
        <EmptyState icon={icon} title="Nothing to rank yet" description={emptyMessage} />
      ) : (
        <LeaderboardList
          entries={entries}
          formatValue={formatValue}
          currentId={currentId}
          highlightLabel={highlightLabel}
        />
      )}
    </section>
  )
}

function LeaderboardList({
  entries,
  formatValue,
  currentId,
  highlightLabel,
}: {
  entries: LeaderboardEntry[]
  formatValue: (value: number) => string
  currentId?: string
  highlightLabel: string
}) {
  const top10 = entries.slice(0, 10)
  const podium = top10.slice(0, 3)
  const rest = top10.slice(3)

  const currentIndex = currentId ? entries.findIndex((entry) => entry.id === currentId) : -1
  const currentIsOutsideTop10 = currentIndex >= 10

  return (
    <div className="flex flex-col gap-3">
      {/* Top 3 podium */}
      <div className="grid grid-cols-3 gap-2">
        {podium.map((entry, i) => (
          <PodiumCard key={entry.id} entry={entry} medal={MEDALS[i]} isFirst={i === 0} formatValue={formatValue} />
        ))}
        {/* Pad with empty slots if fewer than 3 entries exist at all. */}
        {Array.from({ length: Math.max(0, 3 - podium.length) }).map((_, i) => (
          <div
            key={`pad-${i}`}
            className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800"
          />
        ))}
      </div>

      {/* Ranks 4-10: compact list */}
      {rest.length > 0 && (
        <div className="flex min-w-0 flex-col divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-900 dark:border-slate-800">
          {rest.map((entry, i) => (
            <LeaderboardRow key={entry.id} rank={i + 4} entry={entry} formatValue={formatValue} />
          ))}
        </div>
      )}

      {/* Current user/team, only shown when they're NOT already in the Top 10. */}
      {currentIsOutsideTop10 && (
        <div className="overflow-hidden rounded-xl border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10">
          <LeaderboardRow
            rank={currentIndex + 1}
            entry={entries[currentIndex]}
            formatValue={formatValue}
            highlightLabel={highlightLabel}
          />
        </div>
      )}
    </div>
  )
}

/**
 * One Top-3 podium slot. The name is truncated to one line by design (three
 * slots side by side leaves little room), so tapping it toggles a small
 * tooltip-style bubble showing the full name — the podium's own equivalent
 * of a hover title, but tap-driven since this is a mobile-first app where
 * hover isn't a reliable way to reveal anything. A tap-catching backdrop
 * (fixed, invisible, behind the bubble) closes it on a tap anywhere else;
 * tapping the name again also toggles it shut.
 */
function PodiumCard({
  entry,
  medal,
  isFirst,
  formatValue,
}: {
  entry: LeaderboardEntry
  medal: string
  isFirst: boolean
  formatValue: (value: number) => string
}) {
  const [showFullName, setShowFullName] = useState(false)

  return (
    <div
      className={`relative flex flex-col items-center gap-1 rounded-xl border p-3 text-center ${
        isFirst
          ? 'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10'
          : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <span className="text-2xl" aria-hidden="true">
        {medal}
      </span>
      <button
        type="button"
        onClick={() => setShowFullName((prev) => !prev)}
        className="w-full truncate text-xs font-semibold text-slate-900 dark:text-slate-50"
      >
        {entry.name}
      </button>
      <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
        {formatValue(entry.value)}
      </p>

      {showFullName && (
        <>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setShowFullName(false)}
            className="fixed inset-0 z-10 cursor-default"
          />
          <div
            role="tooltip"
            className="absolute bottom-full left-1/2 z-20 mb-2 max-w-[10rem] -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
          >
            {entry.name}
            <span className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-slate-900 dark:bg-slate-100" />
          </div>
        </>
      )}
    </div>
  )
}

function LeaderboardRow({
  rank,
  entry,
  formatValue,
  highlightLabel,
}: {
  rank: number
  entry: LeaderboardEntry
  formatValue: (value: number) => string
  highlightLabel?: string
}) {
  return (
    <div className="flex min-w-0 max-w-[90vw] items-center gap-3 px-3 py-2.5">
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
          highlightLabel
            ? 'bg-emerald-600 text-white'
            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
        }`}
      >
        {rank}
      </span>
      <p className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 dark:text-slate-50">
        {entry.name}
        {highlightLabel && ` (${highlightLabel})`}
      </p>
      <span className="shrink-0 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {formatValue(entry.value)}
      </span>
    </div>
  )
}
