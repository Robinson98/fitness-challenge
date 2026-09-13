import { Outlet } from 'react-router-dom'

/** Centered card shell for Login/Register — no nav, no auth required. */
export function AuthLayout() {
  return (
    <div
      className="flex min-h-dvh items-center justify-center bg-slate-50 p-4 dark:bg-slate-950"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top) + 1rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)',
      }}
    >
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-3xl" aria-hidden="true">
            🏆
          </p>
          <h1 className="mt-2 text-xl font-semibold text-slate-900 dark:text-slate-50">
            Mega Challenge
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            60 days. One goal. Let's go.
          </p>
        </div>
        <Outlet />
      </div>
    </div>
  )
}
