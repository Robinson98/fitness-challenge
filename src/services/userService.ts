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
import type { AppUser, EditableProfile, NewAppUser } from '../types'

const COLLECTION = 'users'

function userRef(userId: string) {
  return doc(db, COLLECTION, userId)
}

/** Get the current user's profile once (non-live). Prefer {@link subscribeToUser}
 *  from a component so the UI stays in sync; use this for one-off reads
 *  (e.g. outside a React lifecycle). */
export async function getUser(userId: string): Promise<AppUser | null> {
  const snap = await getDoc(userRef(userId))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as AppUser) : null
}

export async function createUser(userId: string, user: NewAppUser): Promise<void> {
  const now = Date.now()
  // uid is stored redundantly with the doc id and is never accepted from the
  // caller — see the EditableProfile/NewAppUser split and firestore.rules.
  await setDoc(userRef(userId), { ...user, uid: userId, createdAt: now, updatedAt: now })
}

/** Only the editable-profile fields may be updated from My Profile — uid,
 *  role, challengeId, teamId and email are protected (see firestore.rules
 *  requirement #10) and are intentionally not accepted here. */
export async function updateUser(
  userId: string,
  updates: Partial<EditableProfile>,
): Promise<void> {
  await updateDoc(userRef(userId), { ...updates, updatedAt: Date.now() })
}

/** Live-subscribes to a user's profile doc. Returns the unsubscribe function. */
export function subscribeToUser(
  userId: string,
  onChange: (user: AppUser | null) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  return onSnapshot(
    userRef(userId),
    (snap) => onChange(snap.exists() ? ({ id: snap.id, ...snap.data() } as AppUser) : null),
    onError,
  )
}

/**
 * One-off (non-live) fetch of every user in a given challenge. `users` is
 * owner+admin-only (see firestore.rules) — this only works for a caller
 * whose own users/{uid}.role is 'admin', so the only real caller is
 * missionShortlistService.ts's Admin Daily Mission Shortlist (an admin-only
 * page, gated by AdminRoute). The Home page's participant leaderboards used
 * to call this too, back when `users` was globally readable — that was
 * reversed (see the Participant type's doc comment) once the privacy cost
 * of exposing email/age/height/gender to every other participant was made
 * explicit; they read `name` off participants/{userId} now instead.
 */
export async function getAllUsersForChallenge(challengeId: string): Promise<AppUser[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTION), where('challengeId', '==', challengeId)),
  )
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AppUser)
}
