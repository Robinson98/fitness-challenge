import { useMemo } from 'react'

interface CelebrationOverlayProps {
  /** e.g. ["Weight", "Body Fat"] — see findNewlyAchievedGoals in
   *  utils/goalAchievement.ts, the only place this is decided. */
  achievedLabels: string[]
  onClose: () => void
}

const CONFETTI_COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#a855f7', '#ec4899']
const CONFETTI_PIECE_COUNT = 28
// const AUTO_DISMISS_MS = 10000

interface ConfettiPieceSpec {
  left: number
  delay: number
  duration: number
  color: string
  rotate: number
}

function randomConfetti(): ConfettiPieceSpec[] {
  return Array.from({ length: CONFETTI_PIECE_COUNT }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 1.3 + Math.random() * 0.9,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    rotate: Math.random() * 360,
  }))
}

function formatGoalList(labels: string[]): string {
  if (labels.length === 1) return labels[0]
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`
  return `${labels.slice(0, -1).join(', ')}, and ${labels[labels.length - 1]}`
}

/**
 * Full-screen celebration popped by LogMeasurementCard when a newly-logged
 * measurement crosses one of the participant's goals for the first time
 * (see findNewlyAchievedGoals) — a confetti burst (plain CSS keyframes in
 * index.css, no animation library — same reasoning as
 * UpcomingEventsSection's hand-rolled carousel) behind a small dismissible
 * card naming which goal(s) were just reached. Auto-dismisses after 4s so
 * a participant who doesn't tap anything isn't stuck staring at a modal.
 */
export function CelebrationOverlay({ achievedLabels, onClose }: CelebrationOverlayProps) {
  // Generated once per mount (not on every render) so the confetti doesn't
  // visibly reshuffle if something re-renders this component while it's up.
  const confetti = useMemo(() => randomConfetti(), [])

  // useEffect(() => {
  //   const timeoutId = setTimeout(onClose, AUTO_DISMISS_MS)
  //   return () => clearTimeout(timeoutId)
  // }, [onClose])

  return (
    <div
      role="alertdialog"
      aria-label="Goal achieved"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {confetti.map((piece, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="confetti-piece absolute top-0 h-2.5 w-1.5 rounded-sm"
            style={{
              left: `${piece.left}%`,
              backgroundColor: piece.color,
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
              transform: `rotate(${piece.rotate}deg)`,
            }}
          />
        ))}
      </div>

      <div
        className="celebration-card relative flex flex-col items-center gap-2 rounded-2xl bg-white p-6 text-center shadow-xl dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="text-5xl" aria-hidden="true">
          🎉
        </span>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">Goal Achieved!</h2>
        <p className="max-w-xs text-sm text-slate-600 dark:text-slate-300">
          You've hit your target for {formatGoalList(achievedLabels)}. Amazing work!
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 rounded-xl bg-emerald-600 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          Nice!
        </button>
      </div>
    </div>
  )
}
