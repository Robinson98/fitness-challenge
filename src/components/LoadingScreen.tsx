export function LoadingScreen() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500 dark:border-slate-700 dark:border-t-emerald-400" />
      <p className="text-sm text-slate-500 dark:text-slate-400">Loading…</p>
    </div>
  )
}
