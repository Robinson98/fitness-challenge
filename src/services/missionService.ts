import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type FirestoreError,
} from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from '../firebase/config'
import { compressImageToJpeg } from '../utils/imageCompression'
import type { MissionCompletion, NewMissionCompletion } from '../types'

const COLLECTION = 'missionCompletions'

/** Cap on the *original* file, before compression — mirrors storage.rules. */
const MAX_SOURCE_BYTES = 10 * 1024 * 1024

/**
 * Deterministic id so a participant can have at most one completion record
 * per calendar day — see toDateKey() for how `missionDate` is derived.
 */
function completionId(userId: string, missionDate: string): string {
  return `${userId}_${missionDate}`
}

function completionRef(userId: string, missionDate: string) {
  return doc(db, COLLECTION, completionId(userId, missionDate))
}

/** Always `.jpg` — the client always re-encodes the proof photo as JPEG
 *  before upload (see compressImageToJpeg), regardless of source format. */
function storagePathFor(userId: string, missionDate: string): string {
  return `missionProof/${userId}/${missionDate}.jpg`
}

/** One-off (non-live) lookup of a single day's completion, e.g. for the
 *  proof-photo view. Prefer subscribeToMissionCompletion/-s from a component
 *  so the UI stays in sync. */
export async function getMissionCompletion(
  userId: string,
  missionDate: string,
): Promise<MissionCompletion | null> {
  const snap = await getDoc(completionRef(userId, missionDate))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as MissionCompletion) : null
}

/**
 * Completes (or replaces the proof for) one day's mission: compresses the
 * photo, uploads it to Cloud Storage, and only *then* writes/updates the
 * Firestore record — a failed upload never marks anything complete, per the
 * completion-flow requirement. Re-running this for a day that's already
 * logged overwrites both the Storage object and the Firestore doc in place,
 * which is what lets a participant replace today's proof photo.
 */
export async function completeDailyMission(
  userId: string,
  mission: Pick<NewMissionCompletion, 'challengeId' | 'missionDate'>,
  photoFile: File,
): Promise<void> {
  if (!photoFile.type.startsWith('image/')) {
    throw new Error('Please choose an image file.')
  }
  if (photoFile.size > MAX_SOURCE_BYTES) {
    throw new Error('That image is too large — please choose one under 10 MB.')
  }

  const { blob } = await compressImageToJpeg(photoFile)

  const storagePath = storagePathFor(userId, mission.missionDate)
  await uploadBytes(ref(storage, storagePath), blob, { contentType: 'image/jpeg' })
  const photoUrl = await getDownloadURL(ref(storage, storagePath))

  const docRef = completionRef(userId, mission.missionDate)
  const existing = await getDoc(docRef)
  const now = Date.now()

  // Re-snapshot the owner's current team on every write, not just the first
  // — see MissionCompletion's `teamId` doc comment for why it exists at all
  // (cheap teammate-read rule, no per-document lookup). There's no
  // team-switching flow in this app, so this never actually changes once
  // set; refreshing it on replace is what lets a record made before this
  // field existed (or before its owner had a team) self-heal the next time
  // it's touched, rather than staying permanently invisible to teammates.
  const userSnap = await getDoc(doc(db, 'users', userId))
  const teamId = (userSnap.data()?.teamId as string | null | undefined) ?? null

  if (existing.exists()) {
    // Replacing an already-logged day: identity fields (userId, challengeId,
    // missionDate, createdAt) are left untouched — see firestore.rules.
    await updateDoc(docRef, {
      teamId,
      completed: true,
      completedAt: now,
      photoUrl,
      storagePath,
      updatedAt: now,
    })
  } else {
    await setDoc(docRef, {
      userId,
      challengeId: mission.challengeId,
      missionDate: mission.missionDate,
      teamId,
      completed: true,
      completedAt: now,
      photoUrl,
      storagePath,
      createdAt: now,
      updatedAt: now,
    })
  }
}

/** Live-subscribes to a single day's completion doc. */
export function subscribeToMissionCompletion(
  userId: string,
  missionDate: string,
  onChange: (completion: MissionCompletion | null) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  return onSnapshot(
    completionRef(userId, missionDate),
    (snap) =>
      onChange(snap.exists() ? ({ id: snap.id, ...snap.data() } as MissionCompletion) : null),
    onError,
  )
}

/**
 * Live-subscribes to a user's full mission-completion history, oldest first
 * — enough for a calendar to just look up whether a given date is present.
 */
export function subscribeToMissionCompletions(
  userId: string,
  onChange: (completions: MissionCompletion[]) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  const completionsQuery = query(
    collection(db, COLLECTION),
    where('userId', '==', userId),
    orderBy('missionDate', 'asc'),
  )
  return onSnapshot(
    completionsQuery,
    (snap) =>
      onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MissionCompletion)),
    onError,
  )
}

/**
 * Live-subscribes to every completion belonging to a set of users in one
 * query (`in`, capped at 30 by Firestore — teams are capped at 4, so this
 * never comes close) — used by useTeamScore to compute a whole team's XP
 * without fanning out one listener per member. Unordered: callers only need
 * counts/lookups by userId+missionDate, not a sorted feed.
 *
 * Requires firestore.rules to let a participant read a teammate's
 * completions (not just their own) — see the missionCompletions read rule's
 * isSameTeamId(resource.data.teamId) branch. That's a denormalized-field
 * comparison, not a per-document get()/exists() lookup, on purpose: this
 * query can return dozens of documents at once, and Firestore caps how many
 * external document reads a single request's rule evaluation may perform —
 * a per-document lookup here previously failed with an `internal` error
 * once a team had more than a handful of completions between them.
 */
/**
 * One-off (non-live) fetch of every completion record in a given challenge —
 * used by missionShortlistService.ts to compute the Daily Mission Shortlist
 * across every participant in one query, the same getAllXForChallenge
 * pattern as measurementService.ts/participantService.ts/userService.ts.
 * Globally readable — see firestore.rules — same trade-off as those.
 */
export async function getAllMissionCompletionsForChallenge(
  challengeId: string,
): Promise<MissionCompletion[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTION), where('challengeId', '==', challengeId)),
  )
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MissionCompletion)
}

export function subscribeToMissionCompletionsForUsers(
  userIds: string[],
  onChange: (completions: MissionCompletion[]) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  if (userIds.length === 0) {
    onChange([])
    return () => {}
  }
  const completionsQuery = query(collection(db, COLLECTION), where('userId', 'in', userIds))
  return onSnapshot(
    completionsQuery,
    (snap) =>
      onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MissionCompletion)),
    onError,
  )
}
