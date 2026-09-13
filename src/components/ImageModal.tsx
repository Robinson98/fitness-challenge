import { useEffect } from 'react'

interface ImageModalProps {
  imageUrl: string
  alt: string
  title: string
  subtitle?: string
  onClose: () => void
}

/**
 * Full-size "click to view larger" image viewer — a fixed overlay, not a
 * shared <dialog> primitive (there isn't one elsewhere in the app yet).
 * Generic on purpose: used for both mission proof photos (ProofPhotoModal)
 * and InBody report photos (MeasurementHistoryTable), so the two can't
 * visually drift apart.
 */
export function ImageModal({ imageUrl, alt, title, subtitle, onClose }: ImageModalProps) {
  // Close on Escape, and stop the page from scrolling behind the overlay.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-full w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={imageUrl}
          alt={alt}
          className="max-h-[70vh] w-full object-contain bg-slate-100 dark:bg-slate-950"
        />
        <div className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">{title}</p>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
