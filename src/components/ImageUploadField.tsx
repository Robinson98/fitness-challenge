import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { ProgressBar } from './ProgressBar'

interface ImageUploadFieldProps {
  id: string
  label: string
  file: File | null
  onFileChange: (file: File | null) => void
  /** 0-100 while an upload is in progress; omit/null otherwise. */
  uploadProgress?: number | null
  disabled?: boolean
  /** Purely cosmetic (an asterisk + "required" placeholder copy) — this
   *  component never blocks submission itself, since it has no submit
   *  button of its own. The caller (LogMeasurementCard) owns the actual
   *  "can't submit without a file" check, backed by createMeasurement()'s
   *  required parameter and firestore.rules' create validation — all three
   *  layers need to agree, not just this one. */
  required?: boolean
}

/**
 * Reusable "attach a photo" field: picker, live preview, and an upload
 * progress bar. Doesn't upload anything itself — that's the caller's job
 * (see createMeasurement in measurementService.ts) — this only manages the
 * picked File locally and renders whatever progress the caller reports
 * back. Used for a measurement's required InBody report photo
 * (LogMeasurementCard — measurements have no edit flow, so this never needs
 * to show a photo that isn't the one just picked in this session).
 *
 * previewUrl is created/revoked in a useEffect, not derived synchronously
 * during render — URL.createObjectURL/revokeObjectURL are real side
 * effects with resource-management consequences (leaks, double-revoke), so
 * they belong in an effect even though that means a one-render lag between
 * `file` changing and the preview appearing. Don't "fix" that lag by moving
 * this logic (or a ref mutation standing in for it) into the render body —
 * that's unsafe under React's Strict Mode double-render behavior.
 */
export function ImageUploadField({
  id,
  label,
  file,
  onFileChange,
  uploadProgress,
  disabled = false,
  required = false,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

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

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onFileChange(event.target.files?.[0] ?? null)
  }

  function clearSelection() {
    onFileChange(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const isUploading = uploadProgress != null

  return (
    <div className="flex flex-col gap-2">
      <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>

      {previewUrl ? (
        <div className="relative">
          <img
            src={previewUrl}
            alt="InBody report preview"
            className="h-32 w-full rounded-lg object-cover"
          />
          {!disabled && (
            <button
              type="button"
              onClick={clearSelection}
              className="absolute bottom-2 right-2 rounded-lg bg-black/60 px-2 py-1 text-xs font-medium text-white transition-colors hover:bg-black/70"
            >
              Remove
            </button>
          )}
        </div>
      ) : (
        <label
          htmlFor={id}
          className="flex h-32 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-200 text-slate-400 transition-colors hover:border-emerald-400 hover:text-emerald-500 dark:border-slate-800 dark:text-slate-500"
        >
          <span className="text-2xl" aria-hidden="true">
            🧾
          </span>
          <span className="text-xs font-medium">
            Add InBody report photo{!required && ' (optional)'}
          </span>
        </label>
      )}

      <input
        ref={fileInputRef}
        id={id}
        type="file"
        accept="image/*"
        onChange={handleChange}
        disabled={disabled}
        className="hidden"
      />

      {isUploading && (
        <div className="flex items-center gap-2">
          <ProgressBar percent={uploadProgress ?? 0} />
          <span className="w-9 shrink-0 text-right text-xs text-slate-500 dark:text-slate-400">
            {uploadProgress}%
          </span>
        </div>
      )}
    </div>
  )
}
