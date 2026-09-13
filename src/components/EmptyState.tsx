export function EmptyState({
  icon = '📊',
  title,
  description,
}: {
  icon?: string
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
      <span className="text-3xl" aria-hidden="true">
        {icon}
      </span>
      <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {title}
      </p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  )
}
