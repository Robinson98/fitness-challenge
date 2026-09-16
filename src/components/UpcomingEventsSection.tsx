import { useEffect, useRef, useState } from 'react'
import { EmptyState } from './EmptyState'
import { ImageModal } from './ImageModal'
import { formatDate } from '../utils/formatDate'
import type { Event } from '../types'

interface UpcomingEventsSectionProps {
  events: Event[]
  loading: boolean
  error: string | null
}

const AUTO_SCROLL_INTERVAL_MS = 5000

/**
 * Home page's Upcoming Events section — a swipeable, auto-advancing image
 * carousel, image only (no title/date text overlaid). Nearest-event-first
 * ordering and the isPublished/eventDate filtering both already happened in
 * the query (see subscribeToUpcomingEvents in eventService.ts) — this just
 * renders whatever it's given. No admin management UI exists for this
 * feature at all (deliberately out of scope): events are seeded directly in
 * Firestore/Storage via the Firebase Console or the Admin SDK.
 *
 * CSS scroll-snap, not a carousel library — one native horizontally
 * scrolling/swiping track (`snap-x snap-mandatory`), each slide full-width
 * and snapping into place (`snap-center`). Same "hand-roll it, no extra
 * dependency for something this simple" approach as MissionCalendar's month
 * grid elsewhere in this app. `activeIndex` only drives the auto-advance
 * timer/scroll target, not which slide is "selected" for anything else — a
 * completed manual swipe doesn't reset or resync the timer, it just gets
 * overridden by the next tick; holding a press on the track (`isPaused`,
 * via pointer events — covers touch and mouse alike) is the one interaction
 * this does account for, pausing the timer for as long as the press lasts
 * so a swipe/inspection-in-progress is never yanked out from under it.
 *
 * Tapping a slide opens it full-size in the existing ImageModal (shared
 * with mission proof photos and InBody report photos elsewhere in the app,
 * rather than a one-off viewer for just this feature) — a plain
 * <button onClick> per slide, same as those other tap-to-enlarge spots.
 */
export function UpcomingEventsSection({ events, loading, error }: UpcomingEventsSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [viewingEvent, setViewingEvent] = useState<Event | null>(null)

  // Advance every 5s, wrapping back to the first slide after the last —
  // only worth running with more than one image to cycle through, and
  // suspended for as long as the track is being held/pressed.
  useEffect(() => {
    if (events.length <= 1 || isPaused) return
    const intervalId = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % events.length)
    }, AUTO_SCROLL_INTERVAL_MS)
    return () => clearInterval(intervalId)
  }, [events.length, isPaused])

  // Scrolls the track's own horizontal content via track.scrollTo(), NOT
  // slide.scrollIntoView() — scrollIntoView also considers the vertical
  // axis, and its `block: 'nearest'` still scrolls the whole page back up
  // to bring the track into view whenever the track has scrolled out of
  // the viewport (e.g. the visitor scrolled down to the leaderboards while
  // the carousel kept auto-advancing behind them). Computing the target
  // slide's left offset via getBoundingClientRect() and calling
  // track.scrollTo() only ever scrolls the track's own content
  // horizontally — it can't touch the page's scroll position at all.
  useEffect(() => {
    const track = trackRef.current
    if (!track || events.length === 0) return
    const index = Math.min(activeIndex, events.length - 1)
    const slide = track.children[index] as HTMLElement | undefined
    if (!slide) return
    const targetLeft =
      slide.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft
    track.scrollTo({ left: targetLeft, behavior: 'smooth' })
  }, [activeIndex, events.length])

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400">Upcoming Events</h2>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 dark:border-slate-800">
          <div
            className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500 dark:border-slate-700 dark:border-t-emerald-400"
            role="status"
            aria-label="Loading"
          />
        </div>
      ) : error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : events.length === 0 ? (
        <EmptyState
          icon="📅"
          title="No upcoming events at the moment."
          description="Stay tuned for our next activity!"
        />
      ) : (
        <div
          ref={trackRef}
          onPointerDown={() => setIsPaused(true)}
          onPointerUp={() => setIsPaused(false)}
          onPointerCancel={() => setIsPaused(false)}
          onPointerLeave={() => setIsPaused(false)}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1"
        >
          {events.map((event) => (
            <button
              key={event.id}
              type="button"
              onClick={() => setViewingEvent(event)}
              className="flex h-48 w-full shrink-0 snap-center items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
            >
              <img src={event.imageUrl} alt={event.title} className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      )}

      {viewingEvent && (
        <ImageModal
          imageUrl={viewingEvent.imageUrl}
          alt={viewingEvent.title}
          title={viewingEvent.title}
          subtitle={formatDate(viewingEvent.eventDate)}
          description={viewingEvent.description?.trim() || null}
          onClose={() => setViewingEvent(null)}
        />
      )}
    </section>
  )
}
