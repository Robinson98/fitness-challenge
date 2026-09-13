export function ProgressBar({
  percent,
  colorClassName = 'bg-emerald-500',
}: {
  percent: number
  colorClassName?: string
}) {
  const clamped = Math.min(Math.max(percent, 0), 100)
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div
        className={`h-full rounded-full ${colorClassName} transition-all`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
