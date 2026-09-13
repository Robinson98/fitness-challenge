import { collection, doc, getDoc, getDocs, onSnapshot, type FirestoreError } from 'firebase/firestore'
import { db } from '../firebase/config'
import type { Challenge } from '../types'

const COLLECTION = 'challenges'

function challengeRef(challengeId: string) {
  return doc(db, COLLECTION, challengeId)
}

export async function getChallenge(challengeId: string): Promise<Challenge | null> {
  const snap = await getDoc(challengeRef(challengeId))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Challenge) : null
}

/**
 * One-off fetch of every challenge — V1 only ever runs one at a time (see
 * DEFAULT_CHALLENGE_ID), but the schema already supports more, and the
 * Admin Daily Mission Shortlist needs a real "Select Challenge" picker
 * rather than assuming there's exactly one. `challenges` is already
 * readable by any signed-in user (see firestore.rules), so this needed no
 * rule change.
 */
export async function getAllChallenges(): Promise<Challenge[]> {
  const snap = await getDocs(collection(db, COLLECTION))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Challenge)
}

export function subscribeToChallenge(
  challengeId: string,
  onChange: (challenge: Challenge | null) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  return onSnapshot(
    challengeRef(challengeId),
    (snap) => onChange(snap.exists() ? ({ id: snap.id, ...snap.data() } as Challenge) : null),
    onError,
  )
}
