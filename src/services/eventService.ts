import { collection, onSnapshot, orderBy, query, where, type FirestoreError } from 'firebase/firestore'
import { db } from '../firebase/config'
import { startOfDayMillis } from '../utils/formatDate'
import type { Event } from '../types'

const COLLECTION = 'events'

/**
 * Live-subscribes to every published, not-yet-past event, nearest first —
 * the Home page's Upcoming Events section. There's no write path anywhere
 * in this app for `events` (see the Event type doc comment) — this is the
 * only function in this file.
 *
 * `eventDate >= start of today`, not `>= Date.now()`, so an event scheduled
 * for later today doesn't disappear from the list the instant its stored
 * time-of-day passes — events are treated as whole calendar days here, the
 * same bias toDateKey() already applies to mission dates elsewhere in this
 * app (see startOfDayMillis()).
 *
 * Requires the `events` composite index (isPublished ASC, eventDate ASC) in
 * firestore.indexes.json — combining an equality filter with a range/
 * orderBy on a different field always does.
 */
export function subscribeToUpcomingEvents(
  onChange: (events: Event[]) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  const eventsQuery = query(
    collection(db, COLLECTION),
    where('isPublished', '==', true),
    where('eventDate', '>=', startOfDayMillis()),
    orderBy('eventDate', 'asc'),
  )
  return onSnapshot(
    eventsQuery,
    (snap) => onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Event)),
    onError,
  )
}
