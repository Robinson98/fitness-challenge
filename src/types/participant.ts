/**
 * participants/{userId} — one doc per user, doc id == the user's uid.
 * Starting values are the challenge-day-1 baseline and are never edited after
 * creation; target values are the participant's goals and are user-editable.
 *
 * `name` is denormalized from users/{userId} — the ONLY field of another
 * participant's identity visible to anyone else in the challenge (the Home
 * page leaderboards need SOME display name). It lives here specifically so
 * users/{userId} itself can be owner+admin-only: that collection also
 * carries email/age/height/gender, which must never be exposed to other
 * participants, and Firestore rules can't grant read access to just one
 * field of a document. `profileImageUrl` is deliberately NOT duplicated
 * here — nothing in the UI shows another participant's photo (leaderboard
 * rows are text/medals only), so there was nothing to expose it for. Kept
 * in sync by updateParticipantName() (participantService.ts) whenever the
 * owner edits their name via My Profile — see firestore.rules' users/
 * participants comments for the full history (this was tried the other way
 * first — sourcing names straight from users/{userId} — and reversed once
 * the privacy cost was made explicit).
 */
export interface Participant {
  userId: string
  challengeId: string
  name: string
  startingWeight: number
  startingBodyFat: number
  startingMuscleMass: number
  startingVisceralFat: number
  targetWeight: number
  targetBodyFat: number
  targetMuscleMass: number
  targetVisceralFat: number
  createdAt: number
  updatedAt: number
}

export type NewParticipant = Omit<Participant, 'createdAt' | 'updatedAt'>

/** The subset of Participant a user is allowed to edit from My Profile. */
export type EditableGoals = Pick<
  Participant,
  'targetWeight' | 'targetBodyFat' | 'targetMuscleMass' | 'targetVisceralFat'
>
