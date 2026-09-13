import {
  Timestamp,
  addDoc,
  collection,
  documentId,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { db } from '../firebase/config'

/** One page of a paginated collection fetch — kept small relative to
 *  Firestore's own per-query limits so a single page never risks a timeout,
 *  and small enough that the "Fetched: X / Y" progress indicator updates
 *  often on a large collection. */
const PAGE_SIZE = 500

/**
 * Hard ceiling on how many documents a single export will pull into memory.
 * Not a real expected ceiling for this app's actual scale (a few hundred to
 * low thousands of documents per collection) — just a safety net so a
 * mistyped path or an unexpectedly huge collection can't hang the browser
 * tab or blow up memory. The UI surfaces this as a truncation notice, not a
 * silent partial export.
 */
export const MAX_EXPORT_DOCUMENTS = 25_000

export interface AdminDocument {
  id: string
  [field: string]: unknown
}

/**
 * Validates a Firestore path is a *collection* path (not a document path) —
 * an odd number of non-empty, `/`-separated segments, e.g. "users" or
 * "teams/abc123/members". Returns the normalized (no leading/trailing
 * slash) path, or throws with a message suitable for direct display.
 */
export function normalizeCollectionPath(rawPath: string): string {
  const trimmed = rawPath.trim().replace(/^\/+|\/+$/g, '')
  if (!trimmed) {
    throw new Error('Enter a collection path, e.g. "users" or "teams/abc123/members".')
  }
  const segments = trimmed.split('/')
  if (segments.some((segment) => segment.length === 0)) {
    throw new Error('Path can\'t contain empty segments (check for a doubled "//").')
  }
  if (segments.length % 2 === 0) {
    throw new Error(
      'That looks like a document path (even number of segments). Enter a ' +
        'collection path instead, e.g. "users" or "teams/abc123/members".',
    )
  }
  return segments.join('/')
}

/** Converts Firestore-specific value types into plain JSON-friendly values
 *  (strings/numbers/booleans/null/array/object) — recursively, so a nested
 *  object or array of Timestamps is handled too. Everything else (Firestore
 *  DocumentReference, GeoPoint) is serialized to a readable string rather
 *  than left as an SDK object the JSON/table preview or Excel export
 *  wouldn't know what to do with. */
function serializeValue(value: unknown): unknown {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString()
  }
  if (Array.isArray(value)) {
    return value.map(serializeValue)
  }
  if (value && typeof value === 'object') {
    // GeoPoint and DocumentReference both duck-type recognizably without an
    // extra import: a GeoPoint has latitude/longitude numbers, a
    // DocumentReference has a `path` string.
    const obj = value as Record<string, unknown>
    if (typeof obj.latitude === 'number' && typeof obj.longitude === 'number') {
      return `${obj.latitude},${obj.longitude}`
    }
    if (typeof obj.path === 'string' && typeof obj.id === 'string' && 'firestore' in obj) {
      return `ref:${obj.path}`
    }
    const result: Record<string, unknown> = {}
    for (const [key, nested] of Object.entries(obj)) {
      result[key] = serializeValue(nested)
    }
    return result
  }
  return value
}

function toAdminDocument(snap: QueryDocumentSnapshot<DocumentData>): AdminDocument {
  const data = snap.data()
  const serialized: AdminDocument = { id: snap.id }
  for (const [key, value] of Object.entries(data)) {
    serialized[key] = serializeValue(value)
  }
  return serialized
}

/** One-time count of every document in a collection, billed as a single
 *  read regardless of how many documents match (same aggregation-query
 *  approach as leaderboardService.ts's Team Score) — used to show "Fetched:
 *  X / Y" without downloading Y documents just to know Y. */
export async function getCollectionDocumentCount(collectionPath: string): Promise<number> {
  const snap = await getCountFromServer(collection(db, collectionPath))
  return snap.data().count
}

/**
 * Fetches every document in a collection, paginating PAGE_SIZE at a time
 * (ordered by document id, so pagination is stable without needing an index
 * on any particular field) rather than downloading the whole collection in
 * one query — `onProgress` fires after each page so the UI can show
 * "Fetched: X / Y documents" on a large collection. Stops early, with
 * `truncated: true`, at MAX_EXPORT_DOCUMENTS.
 */
export async function fetchCollectionDocuments(
  collectionPath: string,
  onProgress?: (fetched: number) => void,
): Promise<{ documents: AdminDocument[]; truncated: boolean }> {
  const documents: AdminDocument[] = []
  const collectionRef = collection(db, collectionPath)
  let cursor: QueryDocumentSnapshot<DocumentData> | undefined
  let truncated = false

  for (;;) {
    const pageQuery = cursor
      ? query(collectionRef, orderBy(documentId()), startAfter(cursor), limit(PAGE_SIZE))
      : query(collectionRef, orderBy(documentId()), limit(PAGE_SIZE))

    const snap = await getDocs(pageQuery)
    if (snap.empty) break

    for (const doc of snap.docs) {
      documents.push(toAdminDocument(doc))
    }
    onProgress?.(documents.length)

    if (documents.length >= MAX_EXPORT_DOCUMENTS) {
      // Hit the safety cap. We can't tell for free whether that also
      // happens to be exactly where the collection ends, so this errs
      // toward warning the admin rather than silently under-reporting.
      truncated = true
      break
    }
    if (snap.docs.length < PAGE_SIZE) break
    cursor = snap.docs[snap.docs.length - 1]
  }

  return { documents: documents.slice(0, MAX_EXPORT_DOCUMENTS), truncated }
}

/**
 * Records an export to `adminExportLogs` — a plain authenticated client
 * write, not a cryptographically tamper-proof audit trail (there's no
 * server-side function forcing every export through this call; see
 * firestore.rules and CLAUDE.md for the accepted trade-off). Failures are
 * intentionally swallowed by the caller's try/catch upstream if desired —
 * this function itself just does the write and lets errors propagate, since
 * Admin.tsx decides whether a logging failure should block the download the
 * admin already has in hand.
 */
export async function logAdminExport(entry: {
  adminUid: string
  adminEmail: string
  collectionPath: string
  documentCount: number
}): Promise<void> {
  await addDoc(collection(db, 'adminExportLogs'), {
    ...entry,
    exportedAt: Date.now(),
  })
}
