import { useEffect, useState } from 'react'
import { getMissionShortlist } from '../../services/missionShortlistService'
import { exportMissionShortlistToExcel } from '../../utils/firestoreExport'
import { EmptyState } from '../EmptyState'
import type { Challenge, MissionShortlistEntry } from '../../types'

type Status = 'idle' | 'loading' | 'loaded' | 'error'

interface MissionShortlistCardProps {
  label: string
  requiredDays: number
  challenge: Challenge | null
}

/**
 * One "First N Days" shortlist card. Fetches automatically whenever the
 * selected challenge (or this card's own requiredDays) changes — see
 * MissionShortlistSection — so "Completed: XX participants" is always
 * current without a separate fetch button; "View Shortlist" only toggles
 * whether the already-fetched table is shown, and "Export Excel" exports
 * whatever's already loaded.
 */
export function MissionShortlistCard({ label, requiredDays, challenge }: MissionShortlistCardProps) {
  const [status, setStatus] = useState<Status>('idle')
  const [entries, setEntries] = useState<MissionShortlistEntry[]>([])
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  useEffect(() => {
    if (!challenge) {
      setStatus('idle')
      setEntries([])
      return
    }
    let cancelled = false
    setStatus('loading')
    setError(null)
    setExportError(null)
    getMissionShortlist(challenge, requiredDays)
      .then((result) => {
        if (cancelled) return
        setEntries(result)
        setStatus('loaded')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setStatus('error')
        setError(err instanceof Error ? err.message : 'Could not load this shortlist.')
      })
    return () => {
      cancelled = true
    }
  }, [challenge, requiredDays])

  async function handleExport() {
    setExporting(true)
    setExportError(null)
    try {
      await exportMissionShortlistToExcel(entries, requiredDays)
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Export failed — please try again.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <div>
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {status === 'loading' || status === 'idle'
            ? 'Loading…'
            : status === 'error'
              ? 'Could not load'
              : `Completed: ${entries.length} participant${entries.length === 1 ? '' : 's'}`}
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          disabled={status !== 'loaded'}
          className="flex-1 rounded-xl border border-slate-200 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
        >
          {expanded ? 'Hide Shortlist' : 'View Shortlist'}
        </button>
        <button
          type="button"
          onClick={() => void handleExport()}
          disabled={status !== 'loaded' || entries.length === 0 || exporting}
          className="flex-1 rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
        >
          {exporting ? 'Exporting…' : 'Export Excel'}
        </button>
      </div>

      {exportError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {exportError}
        </p>
      )}

      {expanded && status === 'loaded' && (
        <>
          {entries.length === 0 ? (
            <EmptyState
              icon="🗒️"
              title="No qualifying participants"
              description={`Nobody has completed every day 1–${requiredDays} yet.`}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-600 dark:text-slate-300">
                      Participant Name
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-600 dark:text-slate-300">
                      Team Name
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-600 dark:text-slate-300">
                      Completed Days
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-600 dark:text-slate-300">
                      Required Days
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-600 dark:text-slate-300">
                      Completion Rate
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 font-semibold text-slate-600 dark:text-slate-300">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {entries.map((entry) => (
                    <tr key={entry.userId}>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">
                        {entry.participantName}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">
                        {entry.teamName}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">
                        {entry.completedDays}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">
                        {entry.requiredDays}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300">
                        {entry.completionRate}%
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                          ✅ Qualified
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
