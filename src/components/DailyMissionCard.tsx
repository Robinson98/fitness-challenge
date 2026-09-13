import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useDailyMission } from '../hooks/useDailyMission'
import { withCacheBust } from '../utils/cacheBust'

interface DailyMissionCardProps {
  userId: string
  challengeId: string
}

/**
 * "Today's Mission" card — shows Completed/Not Completed status, lets a
 * participant upload proof, and lets them replace it if they already have.
 * All Firebase logic (status, upload, compression) lives in useDailyMission;
 * this component only renders state and forwards file picks to it.
 */
export function DailyMissionCard({ userId, challengeId }: DailyMissionCardProps) {
  const { mission, uploading, uploadError, uploadProof } = useDailyMission(userId, challengeId)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isReplacing, setIsReplacing] = useState(false)

  // Revoke the previous object URL whenever the selected file changes or
  // this component unmounts, so we don't leak blob URLs.
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null)
  }

  function reset() {
    setFile(null)
    setIsReplacing(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleSubmit() {
    if (!file) return
    try {
      await uploadProof(file)
      reset()
    } catch {
      // uploadError from the hook already carries a message to show; the
      // picked file/preview stay put so the user can just retry.
    }
  }

  const isEditingToday = !mission || isReplacing || file !== null

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Status</span>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            mission
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          {mission ? 'Completed' : 'Not Completed'}
        </span>
      </div>

      {mission && !isEditingToday && (
        <div className="flex items-center gap-3">
          <img
            src={withCacheBust(mission.photoUrl, mission.updatedAt)}
            alt="Today's mission proof"
            className="h-16 w-16 shrink-0 rounded-lg object-cover"
          />
          <div className="flex-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Nice work — see you tomorrow!
            </p>
            <button
              type="button"
              onClick={() => setIsReplacing(true)}
              className="mt-1 text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Replace proof photo
            </button>
          </div>
        </div>
      )}

      {isEditingToday && (
        <>
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Selected mission proof preview"
              className="h-40 w-full rounded-lg object-cover"
            />
          ) : (
            <label
              htmlFor="mission-photo"
              className="flex h-40 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-200 text-slate-400 transition-colors hover:border-emerald-400 hover:text-emerald-500 dark:border-slate-800 dark:text-slate-500"
            >
              <span className="text-2xl" aria-hidden="true">
                📸
              </span>
              <span className="text-xs font-medium">Take or choose a photo</span>
            </label>
          )}

          <input
            ref={fileInputRef}
            id="mission-photo"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {uploadError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {uploadError}
            </p>
          )}

          <div className="flex gap-3">
            {(file || isReplacing) && (
              <button
                type="button"
                onClick={reset}
                disabled={uploading}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={file ? handleSubmit : () => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {uploading ? 'Uploading…' : 'Upload Proof'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
