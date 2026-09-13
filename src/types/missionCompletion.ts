/**
 * missionCompletions/{userId}_{missionDate} — one daily-mission completion
 * record per participant per day, proven by a photo in Cloud Storage. Doc id
 * is deterministic (see missionService.ts) so a participant can have at most
 * one record per day, and "is today done?" / "replace today's proof" are
 * both direct doc operations rather than a query.
 */
export interface MissionCompletion {
  id: string
  userId: string
  challengeId: string
  /** Snapshot of the owner's team at creation time (or null if teamless) —
   *  see the identical field on Measurement for why this is denormalized
   *  here rather than checked via a per-document rules lookup. */
  teamId: string | null
  /** yyyy-mm-dd, see toDateKey() in src/utils/formatDate.ts. */
  missionDate: string
  completed: boolean
  /** Epoch millis of the most recent successful proof upload. */
  completedAt: number
  /** Cloud Storage download URL for the compressed proof photo. */
  photoUrl: string
  /** Cloud Storage object path the photo lives at — always
   *  `missionProof/{userId}/{missionDate}.jpg` — kept as its own field so it
   *  doesn't need to be re-derived from photoUrl for cleanup/admin tooling. */
  storagePath: string
  createdAt: number
  updatedAt: number
}

export type NewMissionCompletion = Omit<MissionCompletion, 'id' | 'createdAt' | 'updatedAt'>
