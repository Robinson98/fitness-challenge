import { Link, Outlet } from 'react-router-dom'
import { SideNav } from '../components/SideNav'
import { BottomNav } from '../components/BottomNav'
import { signOutUser } from '../services/authService'
import { isFirebaseConfigured } from '../firebase/config'
import { useAuth } from '../hooks/useAuth'
import { useUserProfile } from '../hooks/useUserProfile'

/**
 * Shell for every authenticated screen: a SideNav on md+ widths, a
 * bottom tab bar below that. Unlike the original phone-width-only shell,
 * this one widens on desktop to fit the sidebar per the V1 spec's
 * "sidebar or suitable responsive navigation" requirement.
 */
export function AppLayout() {
  // Deliberately not in NAV_ITEMS (SideNav/BottomNav render that list for
  // every authenticated user, admin or not) — this header link is the only
  // UI entry point into /admin, and only ever rendered for a role==='admin'
  // user. AdminRoute is still the real gate; this is just discoverability.
  const { firebaseUser } = useAuth()
  const { user } = useUserProfile(firebaseUser?.uid)
  const isAdmin = user?.role === 'admin'

  return (
    <div className="mx-auto flex h-dvh max-w-5xl md:border-x md:border-slate-200 md:dark:border-slate-800">
      <SideNav />

      <div className="flex h-dvh flex-1 flex-col bg-white dark:bg-slate-950">
        <header
          className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800"
          style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' }}
        >
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              Mega Challenge
            </h1>
            {!isFirebaseConfigured && (
              <span
                title="Firebase isn't configured — showing bundled demo data. See .env.example."
                className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/10 dark:text-amber-400"
              >
                Demo mode
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            {isAdmin && (
              <Link
                to="/admin"
                className="text-sm font-medium text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Admin
              </Link>
            )}
            {isFirebaseConfigured && (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="text-sm font-medium text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Logout
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>

        <BottomNav />
      </div>
    </div>
  )
}
