import { flattenDocumentForExcel } from '../../utils/firestoreExport'
import type { AdminDocument } from '../../services/adminService'

/** Only ever previewed, never what actually gets exported — the Excel
 *  export always includes every fetched document (see Admin.tsx), this cap
 *  just keeps the on-screen table from choking the browser on a large
 *  collection. */
const PREVIEW_ROW_LIMIT = 50

/** Table preview of fetched documents — flattens the same way the Excel
 *  export does (nested objects/arrays as JSON strings), so what the admin
 *  sees here matches what ends up in a spreadsheet column. Columns are the
 *  union of keys across the previewed rows, since documents in the same
 *  collection aren't guaranteed to share an identical schema. */
export function DataTablePreview({ documents }: { documents: AdminDocument[] }) {
  const previewRows = documents.slice(0, PREVIEW_ROW_LIMIT)
  const columns = Array.from(
    previewRows.reduce((set, doc) => {
      for (const key of Object.keys(doc)) set.add(key)
      return set
    }, new Set<string>()),
  )

  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
          <thead className="bg-slate-50 dark:bg-slate-900">
            <tr>
              {columns.map((column) => (
                <th
                  key={column}
                  className="whitespace-nowrap px-3 py-2 font-semibold text-slate-600 dark:text-slate-300"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {previewRows.map((doc) => {
              const row = flattenDocumentForExcel(doc)
              return (
                <tr key={doc.id}>
                  {columns.map((column) => {
                    const cell = row[column]
                    const text = cell === null || cell === undefined ? '—' : String(cell)
                    return (
                      <td
                        key={column}
                        title={text}
                        className="max-w-xs truncate whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300"
                      >
                        {text}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {documents.length > PREVIEW_ROW_LIMIT && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Showing first {PREVIEW_ROW_LIMIT} of {documents.length} documents. The Excel export
          includes all of them.
        </p>
      )}
    </div>
  )
}
