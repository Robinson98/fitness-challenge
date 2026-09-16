/**
 * events/{eventId} — Upcoming Events shown on the Home page. There's no
 * in-app create/update/delete flow for this collection at all (deliberately
 * out of scope — no Admin event management) — events are seeded directly in
 * Firestore/Storage via the Firebase Console or the Admin SDK, the same way
 * challenges/{challengeId} is.
 */
export interface Event {
  id: string
  title: string
  /** Epoch millis — same convention as every other date field in this app
   *  (Challenge.startDate, Measurement.measuredAt, ...), never a Firestore
   *  Timestamp. */
  eventDate: number
  /** Cloud Storage download URL for the event's cover image, always at
   *  `events/{eventId}/cover.jpg` (see imageStoragePath) — set when the
   *  event doc is seeded, not by any code in this app. */
  imageUrl: string
  imageStoragePath: string
  /** Shown in the event detail view opened from the Upcoming Events
   *  carousel. Optional/nullable since events seeded before this field
   *  existed won't have it — render the detail view without a description
   *  section rather than assuming it's always present. */
  description?: string | null
  /** Only `isPublished == true` events with a future-or-today `eventDate`
   *  are ever queried for the Home page — see subscribeToUpcomingEvents(). */
  isPublished: boolean
  createdAt: number
}
