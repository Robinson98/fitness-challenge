/** measurements/{measurementId} — one weekly check-in for a user. */
export interface Measurement {
  id: string
  userId: string
  challengeId: string
  /** Challenge week number, 0 = baseline/day-1 measurement. */
  week: number
  /** Epoch millis of when the measurement was taken. */
  measuredAt: number
  weight: number
  bodyFat: number
  muscleMass: number
  visceralFat: number
  /** Cloud Storage download URL for the measurement's InBody report photo.
   *  Required going forward — createMeasurement() and firestore.rules both
   *  reject a create with no photo — but stays nullable in the type because
   *  it's still `string | null` in the actual data for any measurement
   *  created before that requirement existed; nothing backfills those.
   *  Always both-or-neither with inbodyStoragePath. */
  inbodyImageUrl: string | null
  /** Cloud Storage object path the InBody photo lives at — always
   *  `inbody/{userId}/{measurementId}.jpg` — kept as its own field so it
   *  doesn't need to be re-derived from inbodyImageUrl for cleanup/admin
   *  tooling (same reasoning as MissionCompletion.storagePath). Nullable
   *  for the same "required now, but not retroactively" reason as
   *  inbodyImageUrl. */
  inbodyStoragePath: string | null
  createdAt: number
  updatedAt: number
}

export type NewMeasurement = Omit<Measurement, 'id' | 'createdAt' | 'updatedAt'>
