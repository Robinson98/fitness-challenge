import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  type FirestoreError,
} from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage'
import { db, storage } from '../firebase/config'
import { compressImageToJpeg } from '../utils/imageCompression'
import type { Measurement, NewMeasurement } from '../types'

const COLLECTION = 'measurements'

/** Cap on the *original* InBody photo, before compression — mirrors storage.rules. */
const MAX_INBODY_SOURCE_BYTES = 10 * 1024 * 1024

/**
 * Deterministic id so a participant can have at most one measurement per
 * challenge week. Creating a week that's already logged hits this same doc
 * and is rejected by firestore.rules as an update, not a second create —
 * see createMeasurement. Measurements are otherwise immutable once
 * created: there's no correction/edit flow — deleteMeasurement() removes a
 * mistaken record entirely, freeing its week up so createMeasurement() can
 * be called again for it.
 */
function measurementId(userId: string, week: number): string {
  return `${userId}_w${week}`
}

function measurementRef(userId: string, week: number) {
  return doc(db, COLLECTION, measurementId(userId, week))
}

/** Always `.jpg` — the client always re-encodes the InBody photo as JPEG
 *  before upload (see compressImageToJpeg), regardless of source format. */
function inbodyStoragePathFor(userId: string, week: number): string {
  return `inbody/${userId}/${measurementId(userId, week)}.jpg`
}

interface InBodyUploadResult {
  inbodyImageUrl: string
  inbodyStoragePath: string
}

/**
 * Compresses and uploads a measurement's InBody report photo, reporting
 * progress via `onProgress` (0-100) — uses `uploadBytesResumable` rather
 * than the fire-and-forget `uploadBytes` missionService.ts uses, since this
 * is the one upload in the app the UI needs to show real progress for.
 */
async function uploadInBodyImage(
  userId: string,
  week: number,
  photoFile: File,
  onProgress?: (percent: number) => void,
): Promise<InBodyUploadResult> {
  if (!photoFile.type.startsWith('image/')) {
    throw new Error('Please choose an image file.')
  }
  if (photoFile.size > MAX_INBODY_SOURCE_BYTES) {
    throw new Error('That image is too large — please choose one under 10 MB.')
  }

  const { blob } = await compressImageToJpeg(photoFile)
  const inbodyStoragePath = inbodyStoragePathFor(userId, week)
  const storageRef = ref(storage, inbodyStoragePath)

  await new Promise<void>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, blob, { contentType: 'image/jpeg' })
    task.on(
      'state_changed',
      (snapshot) => {
        onProgress?.(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100))
      },
      reject,
      () => resolve(),
    )
  })

  const inbodyImageUrl = await getDownloadURL(storageRef)
  return { inbodyImageUrl, inbodyStoragePath }
}

/**
 * Logs a participant's weigh-out for one challenge week (1-8 — see
 * MEASUREMENT_WEEKS). An InBody report photo is required — see
 * firestore.rules, which rejects a create with no inbodyImageUrl — so
 * `inbodyPhotoFile` isn't optional here either; there's no way to end up
 * with a measurement that has no proof. Rejects with a Firestore
 * `permission-denied` error if that week has already been logged; callers
 * should catch that and show "You've already logged Week N" rather than a
 * generic error.
 *
 * The photo is uploaded *before* the measurement doc is written — a failed
 * upload never creates a measurement with a broken or missing photo
 * reference; the whole call rejects instead, same as
 * completeDailyMission()'s "never mark complete on a failed upload" rule.
 */
export async function createMeasurement(
  userId: string,
  measurement: Omit<NewMeasurement, 'userId' | 'inbodyImageUrl' | 'inbodyStoragePath'>,
  inbodyPhotoFile: File,
  onInbodyUploadProgress?: (percent: number) => void,
): Promise<void> {
  const inbody = await uploadInBodyImage(userId, measurement.week, inbodyPhotoFile, onInbodyUploadProgress)

  const now = Date.now()
  await setDoc(measurementRef(userId, measurement.week), {
    ...measurement,
    userId,
    inbodyImageUrl: inbody.inbodyImageUrl,
    inbodyStoragePath: inbody.inbodyStoragePath,
    createdAt: now,
    updatedAt: now,
  })
}

/**
 * Deletes a mistaken measurement outright — there's no correction/edit flow
 * (see the doc comment above); the participant re-logs the week from
 * scratch via createMeasurement() instead, which is free to do immediately
 * since deleting frees that week id back up.
 *
 * Deletes the Firestore doc first, then — only if it had one — best-effort
 * deletes its InBody photo from Storage. That order matters: if Storage
 * cleanup fails or is slow, we still end up with the doc gone (the thing
 * the user asked for and is waiting on); the failure mode is an orphaned
 * Storage object, which is harmless and never surfaced as an error back to
 * the caller, not a measurement stuck half-deleted.
 */
export async function deleteMeasurement(userId: string, week: number): Promise<void> {
  const docRef = measurementRef(userId, week)
  const snap = await getDoc(docRef)
  const inbodyStoragePath = snap.data()?.inbodyStoragePath as string | null | undefined

  await deleteDoc(docRef)

  if (inbodyStoragePath) {
    try {
      await deleteObject(ref(storage, inbodyStoragePath))
    } catch {
      // Best-effort — an orphaned Storage object costs nothing functionally
      // and isn't worth failing an otherwise-successful delete over.
    }
  }
}

/**
 * Live-subscribes to a user's full measurement history, oldest first (so
 * charts and history tables can render directly off the array).
 */
export function subscribeToMeasurements(
  userId: string,
  onChange: (measurements: Measurement[]) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  const measurementsQuery = query(
    collection(db, COLLECTION),
    where('userId', '==', userId),
    orderBy('week', 'asc'),
  )
  return onSnapshot(
    measurementsQuery,
    (snap) =>
      onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Measurement)),
    onError,
  )
}

/**
 * One-off (non-live) fetch of every measurement for a given challenge —
 * used by leaderboardService.ts to compute Fat Loss / Muscle Gain rankings
 * across all participants in one query (rather than one query per
 * participant). Globally readable — see firestore.rules — as a deliberate,
 * confirmed trade-off for the Home page's leaderboards.
 */
export async function getAllMeasurementsForChallenge(challengeId: string): Promise<Measurement[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTION), where('challengeId', '==', challengeId)),
  )
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Measurement)
}
