/**
 * Appends a cache-busting query param to a Firebase Storage download URL,
 * keyed by something that changes whenever the underlying file does (a
 * Firestore `updatedAt` timestamp, in every call site in this app).
 *
 * Every photo this app uploads (mission proof, InBody reports) lives at a
 * deterministic, overwritable Storage path — that's what makes "replace
 * today's photo" / "replace this week's InBody photo" possible without a
 * new doc field pointing at a new object. The trade-off: overwriting an
 * object at the same path doesn't reliably change its download URL, so
 * without this, a browser that already fetched the old image for that URL
 * keeps serving it from cache after a successful re-upload — the new bytes
 * are on the server, but the `<img>` tag never re-fetches to see them.
 */
export function withCacheBust(url: string, key: number | string): string {
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}v=${key}`
}
