import { useEffect, useState } from 'react'
import { FirebaseError } from 'firebase/app'
import { completeDailyMission, subscribeToMissionCompletion } from '../services/missionService'
import { isFirebaseConfigured } from '../firebase/config'
import { MOCK_MISSION_COMPLETIONS } from '../data/mockData'
import { toDateKey } from '../utils/formatDate'
import type { MissionCompletion } from '../types'

export interface UseDailyMissionResult {
  /** Today's completion record, or null if not yet completed. */
  mission: MissionCompletion | null
  loading: boolean
  error: string | null
  /** True while a photo is being compressed/uploaded. */
  uploading: boolean
  /** Message from the most recent failed upload attempt, if any. */
  uploadError: string | null
  /** Uploads (or replaces) today's proof photo. Resolves once the mission
   *  doc has been created/updated; the live subscription above then picks
   *  up the change automatically. */
  uploadProof: (file: File) => Promise<void>
}

/**
 * Owns today's daily-mission lifecycle: live status (via a single-doc
 * subscription, not a collection query) plus the upload/replace action and
 * its own transient submitting/error state, so DailyMissionCard only ever
 * talks to this hook, never to Firestore/Storage directly.
 */
export function useDailyMission(
  userId: string | undefined,
  challengeId: string | undefined,
): UseDailyMissionResult {
  const [mission, setMission] = useState<MissionCompletion | null>(null)
  const [isFetching, setIsFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const todayKey = toDateKey()

  useEffect(() => {
    if (!userId) return

    if (!isFirebaseConfigured) {
      setMission(MOCK_MISSION_COMPLETIONS.find((m) => m.missionDate === todayKey) ?? null)
      setIsFetching(false)
      return
    }

    setIsFetching(true)
    setError(null)
    const unsubscribe = subscribeToMissionCompletion(
      userId,
      todayKey,
      (result) => {
        setMission(result)
        setIsFetching(false)
      },
      (err) => {
        setError(err.message)
        setIsFetching(false)
      },
    )
    return unsubscribe
  }, [userId, todayKey])

  async function uploadProof(file: File): Promise<void> {
    if (!userId || !challengeId) return
    setUploading(true)
    setUploadError(null)
    try {
      await completeDailyMission(userId, { challengeId, missionDate: todayKey }, file)
    } catch (err) {
      // Our own validation throws plain Errors with copy that's already
      // user-facing (file too large / wrong type); anything from
      // Firebase itself (network, permission-denied, ...) gets a generic
      // message instead of a raw error code.
      setUploadError(
        err instanceof FirebaseError || !(err instanceof Error)
          ? 'Could not upload your photo. Please try again.'
          : err.message,
      )
      throw err
    } finally {
      setUploading(false)
    }
  }

  return {
    mission,
    loading: userId ? isFetching : false,
    error,
    uploading,
    uploadError,
    uploadProof,
  }
}
