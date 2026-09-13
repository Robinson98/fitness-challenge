/** challenges/{challengeId} */
export interface Challenge {
  id: string
  name: string
  durationDays: number
  /** Epoch millis. */
  startDate: number
  /** Epoch millis. */
  endDate: number
  status: 'upcoming' | 'active' | 'completed'
  createdAt: number
  updatedAt: number
}
