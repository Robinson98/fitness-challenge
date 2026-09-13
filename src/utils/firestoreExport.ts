import type { AdminDocument } from '../services/adminService'
import type { MissionShortlistEntry } from '../types'

type ExcelCell = string | number | boolean | null

/** A nested object or array can't go into a spreadsheet cell as-is — it's
 *  serialized to a JSON string instead, so the export never silently drops
 *  data (the admin can still read/parse it, just not as separate columns).
 *  Primitives pass through unchanged. */
function flattenValue(value: unknown): ExcelCell {
  if (value === null || value === undefined) return null
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value
  }
  return JSON.stringify(value)
}

/** Flattens one document's fields into a single spreadsheet row. Every
 *  document contributes its own key set to the sheet (SheetJS fills in
 *  blanks for rows missing a given column), so a collection with
 *  inconsistent schemas across documents still exports sensibly. */
export function flattenDocumentForExcel(doc: AdminDocument): Record<string, ExcelCell> {
  const row: Record<string, ExcelCell> = {}
  for (const [key, value] of Object.entries(doc)) {
    row[key] = flattenValue(value)
  }
  return row
}

/** `firestore_{collectionName}_{YYYY-MM-DD_HH-mm}.xlsx`, using the local
 *  time the export was triggered. A subcollection path (e.g.
 *  "teams/abc123/members") has its slashes turned into underscores so it's
 *  still a single valid filename. */
export function buildExportFilename(collectionPath: string, when: Date = new Date()): string {
  const collectionName = collectionPath.replace(/\//g, '_')
  const year = when.getFullYear()
  const month = String(when.getMonth() + 1).padStart(2, '0')
  const day = String(when.getDate()).padStart(2, '0')
  const hour = String(when.getHours()).padStart(2, '0')
  const minute = String(when.getMinutes()).padStart(2, '0')
  return `firestore_${collectionName}_${year}-${month}-${day}_${hour}-${minute}.xlsx`
}

/**
 * Builds a workbook from the fetched documents and triggers a browser
 * download — SheetJS's `writeFile` handles the download itself (creates and
 * clicks a temporary object-URL link), so there's nothing else to wire up
 * here.
 *
 * `xlsx` is dynamically imported rather than imported at module scope: it's
 * a sizeable library (~450KB pre-gzip) that only an admin, on the one /admin
 * page, ever needs — importing it statically would put it in every
 * participant's main bundle for a feature they can't reach.
 */
export async function exportDocumentsToExcel(
  documents: AdminDocument[],
  collectionPath: string,
): Promise<void> {
  const XLSX = await import('xlsx')
  const rows = documents.map(flattenDocumentForExcel)
  const worksheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  // Sheet names are capped at 31 characters and can't contain []:*?/\ — a
  // subcollection path is the most likely thing to violate either.
  const sheetName = collectionPath.replace(/[[\]:*?/\\]/g, '_').slice(0, 31) || 'Data'
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
  XLSX.writeFile(workbook, buildExportFilename(collectionPath))
}

/** One row of the Daily Mission Shortlist export — a fixed, explicitly
 *  ordered column set per the feature spec, unlike exportDocumentsToExcel's
 *  generic "whatever fields the document had" shape above. Object key order
 *  is what SheetJS uses as column order, so this is written out field by
 *  field rather than spread from the entry. */
function toMissionShortlistRow(entry: MissionShortlistEntry) {
  return {
    'Participant ID': entry.userId,
    'Participant Name': entry.participantName,
    'Team ID': entry.teamId ?? '',
    'Team Name': entry.teamName,
    'Completed Days': entry.completedDays,
    'Required Days': entry.requiredDays,
    'Completion Rate': `${entry.completionRate}%`,
    Qualification: entry.qualified ? 'Qualified' : 'Not Qualified',
  }
}

/** `mission_shortlist_first_{requiredDays}_days_{YYYY-MM-DD_HH-mm}.xlsx`,
 *  using local time, mirroring buildExportFilename's convention above. */
export function buildMissionShortlistFilename(requiredDays: number, when: Date = new Date()): string {
  const year = when.getFullYear()
  const month = String(when.getMonth() + 1).padStart(2, '0')
  const day = String(when.getDate()).padStart(2, '0')
  const hour = String(when.getHours()).padStart(2, '0')
  const minute = String(when.getMinutes()).padStart(2, '0')
  return `mission_shortlist_first_${requiredDays}_days_${year}-${month}-${day}_${hour}-${minute}.xlsx`
}

/**
 * Exports a Daily Mission Shortlist to Excel — reuses the exact same
 * dynamic-`import('xlsx')` approach as exportDocumentsToExcel above (see its
 * doc comment for why it's dynamic, not a static import) rather than a
 * second copy of the xlsx wiring, just with this feature's own fixed column
 * order instead of that function's per-document dynamic columns.
 */
export async function exportMissionShortlistToExcel(
  entries: MissionShortlistEntry[],
  requiredDays: number,
): Promise<void> {
  const XLSX = await import('xlsx')
  const rows = entries.map(toMissionShortlistRow)
  const worksheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, `First ${requiredDays} Days`)
  XLSX.writeFile(workbook, buildMissionShortlistFilename(requiredDays))
}
