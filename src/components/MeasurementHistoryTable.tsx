import { useState } from 'react'
import { deleteMeasurement } from '../services/measurementService'
import { formatDate, formatWeekLabel } from '../utils/formatDate'
import { withCacheBust } from '../utils/cacheBust'
import { ImageModal } from './ImageModal'
import type { Measurement } from '../types'

interface MeasurementHistoryTableProps {
  userId: string
  measurements: Measurement[]
  /** True when viewing a teammate's history — hides the Delete action
   *  entirely (only the owner can remove their own measurements, see
   *  firestore.rules). Defaults to false (the owner's own Progress page). */
  readOnly?: boolean
}

/** Small clickable thumbnail for a measurement's InBody report photo, or
 *  nothing at all if it doesn't have one. */
function InbodyThumbnail({
  measurement,
  onOpen,
}: {
  measurement: Measurement
  onOpen: (measurement: Measurement) => void
}) {
  if (!measurement.inbodyImageUrl) {
    return <span className="text-xs text-slate-400 dark:text-slate-600">—</span>
  }
  return (
    <button
      type="button"
      onClick={() => onOpen(measurement)}
      className="block h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 transition-opacity hover:opacity-80 dark:border-slate-800"
    >
      <img
        src={withCacheBust(measurement.inbodyImageUrl, measurement.updatedAt)}
        alt={`InBody report for ${formatWeekLabel(measurement.week)}`}
        className="h-full w-full object-cover"
      />
    </button>
  )
}

/**
 * Inline "delete this measurement?" confirmation, shown in place of a row/
 * card in Measurement History. There's no correction flow any more — a
 * mistaken measurement is removed outright via deleteMeasurement()
 * (src/services/measurementService.ts), and its week becomes available
 * again in "Add Result" (LogMeasurementCard) immediately afterward.
 */
function DeleteConfirm({
  userId,
  measurement,
  onDeleted,
  onCancel,
}: {
  userId: string
  measurement: Measurement
  onDeleted: () => void
  onCancel: () => void
}) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await deleteMeasurement(userId, measurement.week)
      onDeleted()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete this measurement.')
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/60 p-3 dark:border-red-500/30 dark:bg-red-500/5">
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Delete {formatWeekLabel(measurement.week)}?
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          This can't be undone — including its InBody photo, if it has one. You can log a
          new measurement for this week right after.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={deleting}
          className="flex-1 rounded-xl border border-slate-200 bg-white py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void handleDelete()}
          disabled={deleting}
          className="flex-1 rounded-xl bg-red-600 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
        >
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  )
}

/** Desktop table + mobile card list of a participant's measurement history,
 *  with an inline "Delete" action (with confirmation) unless readOnly, and
 *  an InBody report thumbnail (click to view larger) where available. */
export function MeasurementHistoryTable({
  userId,
  measurements,
  readOnly = false,
}: MeasurementHistoryTableProps) {
  const newestFirst = [...measurements].reverse()
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [viewedMeasurement, setViewedMeasurement] = useState<Measurement | null>(null)

  return (
    <>
      {/* Desktop/tablet: table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block dark:border-slate-800">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="px-4 py-2.5 font-medium">Week</th>
              <th className="px-4 py-2.5 font-medium">Weight</th>
              <th className="px-4 py-2.5 font-medium">Body Fat</th>
              <th className="px-4 py-2.5 font-medium">Muscle</th>
              <th className="px-4 py-2.5 font-medium">Visceral Fat</th>
              <th className="px-4 py-2.5 font-medium">InBody</th>
              {!readOnly && <th className="px-4 py-2.5 font-medium" aria-hidden="true" />}
            </tr>
          </thead>
          <tbody>
            {newestFirst.map((m) =>
              deletingId === m.id ? (
                <tr key={m.id} className="border-b border-slate-100 last:border-0 dark:border-slate-900">
                  <td colSpan={7} className="p-3">
                    <DeleteConfirm
                      userId={userId}
                      measurement={m}
                      onDeleted={() => setDeletingId(null)}
                      onCancel={() => setDeletingId(null)}
                    />
                  </td>
                </tr>
              ) : (
                <tr
                  key={m.id}
                  className="border-b border-slate-100 last:border-0 dark:border-slate-900"
                >
                  <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-100">
                    {formatWeekLabel(m.week)}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {m.weight.toFixed(1)} kg
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {m.bodyFat.toFixed(1)}%
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {m.muscleMass.toFixed(1)} kg
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {m.visceralFat.toFixed(1)}
                  </td>
                  <td className="px-4 py-2.5">
                    <InbodyThumbnail measurement={m} onOpen={setViewedMeasurement} />
                  </td>
                  {!readOnly && (
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDeletingId(m.id)}
                        className="text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile: cards */}
      <div className="flex flex-col gap-2 md:hidden">
        {newestFirst.map((m) =>
          deletingId === m.id ? (
            <DeleteConfirm
              key={m.id}
              userId={userId}
              measurement={m}
              onDeleted={() => setDeletingId(null)}
              onCancel={() => setDeletingId(null)}
            />
          ) : (
            <div key={m.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {formatWeekLabel(m.week)}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDate(m.measuredAt)}
                  </span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => setDeletingId(m.id)}
                      className="text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="grid flex-1 grid-cols-2 gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <span>Weight: {m.weight.toFixed(1)} kg</span>
                  <span>Body Fat: {m.bodyFat.toFixed(1)}%</span>
                  <span>Muscle: {m.muscleMass.toFixed(1)} kg</span>
                  <span>Visceral: {m.visceralFat.toFixed(1)}</span>
                </div>
                {m.inbodyImageUrl && (
                  <InbodyThumbnail measurement={m} onOpen={setViewedMeasurement} />
                )}
              </div>
            </div>
          ),
        )}
      </div>

      {viewedMeasurement?.inbodyImageUrl && (
        <ImageModal
          imageUrl={withCacheBust(viewedMeasurement.inbodyImageUrl, viewedMeasurement.updatedAt)}
          alt={`InBody report for ${formatWeekLabel(viewedMeasurement.week)}`}
          title={formatWeekLabel(viewedMeasurement.week)}
          subtitle={`InBody report · ${formatDate(viewedMeasurement.measuredAt)}`}
          onClose={() => setViewedMeasurement(null)}
        />
      )}
    </>
  )
}
