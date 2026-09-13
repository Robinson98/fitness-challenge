import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type FirestoreError,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import type { EditableGoals, NewParticipant, Participant } from '../types'

const COLLECTION = 'participants'

function participantRef(userId: string) {
  // Doc id == userId, so security rules can check ownership without a
  // separate field, and lookups are a direct get instead of a query.
  return doc(db, COLLECTION, userId)
}

export async function getParticipant(userId: string): Promise<Participant | null> {
  const snap = await getDoc(participantRef(userId))
  return snap.exists() ? (snap.data() as Participant) : null
}

export async function createParticipant(
  userId: string,
  participant: Omit<NewParticipant, 'userId'>,
): Promise<void> {
  const now = Date.now()
  await setDoc(participantRef(userId), {
    ...participant,
    userId,
    createdAt: now,
    updatedAt: now,
  })
}

/** Only the four target-goal fields are user-editable; starting values are fixed. */
export async function updateParticipantGoals(
  userId: string,
  goals: EditableGoals,
): Promise<void> {
  await updateDoc(participantRef(userId), { ...goals, updatedAt: Date.now() })
}

/**
 * Re-syncs the denormalized `name` this doc carries — see the Participant
 * type's doc comment for why it lives here at all. Called alongside
 * updateUser() whenever My Profile saves a name change (Profile.tsx), so
 * participants/{userId} never drifts out of sync with the name the owner
 * actually set on users/{userId}. A separate call/write from
 * updateParticipantGoals() on purpose: this is syncing an identity field
 * from a different source of truth, not editing a goal.
 */
export async function updateParticipantName(userId: string, name: string): Promise<void> {
  await updateDoc(participantRef(userId), { name, updatedAt: Date.now() })
}

export function subscribeToParticipant(
  userId: string,
  onChange: (participant: Participant | null) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  return onSnapshot(
    participantRef(userId),
    (snap) => onChange(snap.exists() ? (snap.data() as Participant) : null),
    onError,
  )
}

/**
 * One-off (non-live) fetch of every participant in a given challenge — used
 * by leaderboardService.ts to compute the Fat Loss / Muscle Gain
 * leaderboards across all participants in one query. Globally readable —
 * see firestore.rules — as a deliberate, confirmed trade-off for the Home
 * page's leaderboards.
 */
export async function getAllParticipantsForChallenge(challengeId: string): Promise<Participant[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTION), where('challengeId', '==', challengeId)),
  )
  return snap.docs.map((d) => d.data() as Participant)
}
