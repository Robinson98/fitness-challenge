import { useState, type FormEvent } from 'react'
import { FirebaseError } from 'firebase/app'
import { useAuth } from '../hooks/useAuth'
import {
  MAX_EXPORT_DOCUMENTS,
  fetchCollectionDocuments,
  getCollectionDocumentCount,
  logAdminExport,
  normalizeCollectionPath,
  type AdminDocument,
} from '../services/adminService'
import { exportDocumentsToExcel } from '../utils/firestoreExport'
import { FormField } from '../components/FormField'
import { EmptyState } from '../components/EmptyState'
import { DataTablePreview } from '../components/admin/DataTablePreview'
import { MissionShortlistSection } from '../components/admin/MissionShortlistSection'

type FetchStatus = 'idle' | 'loading' | 'loaded' | 'error'
type PreviewView = 'table' | 'json'

const JSON_PREVIEW_LIMIT = 50

/**
 * Admin Firestore Data Export — browse any collection path the signed-in
 * admin's Firestore rules grant them (see firestore.rules' `isAdmin()` and
 * the `match /{document=**}` catch-all) and export it to Excel.
 *
 * Reuses the app's existing layers rather than a parallel admin stack:
 * AdminRoute (src/routes/AdminRoute.tsx) is the only gate — it reads the
 * same tamper-proof `users/{uid}.role` field every other part of the app
 * already trusts, there's no separate admin login. adminService.ts is a
 * services/*.ts file like any other, just one that takes an arbitrary
 * collection path instead of a fixed collection name.
 */
export function Admin() {
  const { firebaseUser } = useAuth()

  const [path, setPath] = useState('')
  const [status, setStatus] = useState<FetchStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [fetchedPath, setFetchedPath] = useState<string | null>(null)
  const [documents, setDocuments] = useState<AdminDocument[]>([])
  const [totalCount, setTotalCount] = useState<number | null>(null)
  const [fetchedCount, setFetchedCount] = useState(0)
  const [truncated, setTruncated] = useState(false)
  const [view, setView] = useState<PreviewView>('table')
  const [exporting, setExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState<string | null>(null)

  function resetResults() {
    setStatus('idle')
    setError(null)
    setFetchedPath(null)
    setDocuments([])
    setTotalCount(null)
    setFetchedCount(0)
    setTruncated(false)
    setExportMessage(null)
  }

  function handleClear() {
    setPath('')
    resetResults()
  }

  async function handleFetch(event: FormEvent) {
    event.preventDefault()

    let normalized: string
    try {
      normalized = normalizeCollectionPath(path)
    } catch (err) {
      resetResults()
      setStatus('error')
      setError(err instanceof Error ? err.message : 'Invalid collection path.')
      return
    }

    resetResults()
    setStatus('loading')
    try {
      // Count first (one aggregation read, same pattern as the Home page's
      // Team Score leaderboard) so the progress indicator has a "Y" to show
      // against before the full page-by-page fetch even starts.
      const count = await getCollectionDocumentCount(normalized)
      setTotalCount(count)

      const result = await fetchCollectionDocuments(normalized, setFetchedCount)
      setDocuments(result.documents)
      setTruncated(result.truncated)
      setFetchedPath(normalized)
      setStatus('loaded')
    } catch (err) {
      setStatus('error')
      setError(
        err instanceof FirebaseError && err.code === 'permission-denied'
          ? "You don't have access to that path, or it doesn't exist."
          : err instanceof Error
            ? err.message
            : 'Could not fetch that collection. Please try again.',
      )
    }
  }

  async function handleExport() {
    if (!fetchedPath || documents.length === 0 || !firebaseUser) return

    setExporting(true)
    setExportMessage(null)
    try {
      await exportDocumentsToExcel(documents, fetchedPath)
    } catch (err) {
      setExportMessage(
        `Export failed — ${err instanceof Error ? err.message : 'please try again.'}`,
      )
      setExporting(false)
      return
    }

    // The download already happened by this point — a logging failure is
    // reported but never made to look like the export itself failed (see
    // logAdminExport's doc comment on why this isn't a tamper-proof trail).
    try {
      await logAdminExport({
        adminUid: firebaseUser.uid,
        adminEmail: firebaseUser.email ?? '',
        collectionPath: fetchedPath,
        documentCount: documents.length,
      })
      setExportMessage(`Exported ${documents.length} document${documents.length === 1 ? '' : 's'}.`)
    } catch {
      setExportMessage(
        `Exported ${documents.length} document${documents.length === 1 ? '' : 's'} — the ` +
          'download succeeded, but recording this export to the activity log failed.',
      )
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 p-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
          Firestore Data Export
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Browse any collection and export it to Excel. Every export is recorded to the
          activity log.
        </p>
      </div>

      <form onSubmit={(e) => void handleFetch(e)} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <FormField
            id="admin-collection-path"
            label="Collection path"
            placeholder='e.g. "users" or "teams/abc123/members"'
            value={path}
            onChange={(e) => setPath(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={status === 'loading' || path.trim().length === 0}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {status === 'loading' ? 'Fetching…' : 'Fetch Data'}
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={status === 'loading'}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Clear
          </button>
        </div>
      </form>

      {status === 'loading' && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Fetched: {fetchedCount} / {totalCount ?? '…'} documents
        </p>
      )}

      {status === 'error' && error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {status === 'loaded' && documents.length === 0 && (
        <EmptyState
          icon="📭"
          title="No documents found"
          description={`"${fetchedPath}" exists but has no documents, or doesn't exist.`}
        />
      )}

      {status === 'loaded' && documents.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-slate-50">
                {documents.length}
              </span>{' '}
              document{documents.length === 1 ? '' : 's'} in{' '}
              <span className="font-mono">{fetchedPath}</span>
              {totalCount !== null && totalCount !== documents.length && !truncated && (
                <> (of {totalCount} total)</>
              )}
            </p>
            <div className="flex overflow-hidden rounded-lg border border-slate-200 text-xs font-medium dark:border-slate-800">
              <button
                type="button"
                onClick={() => setView('table')}
                className={`px-3 py-1.5 transition-colors ${
                  view === 'table'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-900'
                }`}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => setView('json')}
                className={`px-3 py-1.5 transition-colors ${
                  view === 'json'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-900'
                }`}
              >
                JSON
              </button>
            </div>
          </div>

          {truncated && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              Stopped at the {MAX_EXPORT_DOCUMENTS.toLocaleString()}-document safety limit — this
              collection may have more documents than shown here.
            </p>
          )}

          {view === 'table' ? (
            <DataTablePreview documents={documents} />
          ) : (
            <div className="max-h-96 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
              <pre className="text-xs text-slate-700 dark:text-slate-300">
                {JSON.stringify(documents.slice(0, JSON_PREVIEW_LIMIT), null, 2)}
              </pre>
              {documents.length > JSON_PREVIEW_LIMIT && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Showing first {JSON_PREVIEW_LIMIT} of {documents.length} documents. The Excel
                  export includes all of them.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting}
            className="self-start rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            {exporting ? 'Exporting…' : 'Export to Excel'}
          </button>

          {exportMessage && (
            <p className="text-sm text-slate-600 dark:text-slate-300">{exportMessage}</p>
          )}
        </div>
      )}

      <hr className="border-slate-200 dark:border-slate-800" />

      <MissionShortlistSection />
    </div>
  )
}
