import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from './navConfig'

/** Mobile/tablet nav — hidden at desktop widths in favor of SideNav. */
export function BottomNav() {
  return (
    <nav
      className="flex border-t border-slate-200 bg-white/95 backdrop-blur
        md:hidden dark:border-slate-800 dark:bg-slate-900/95"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors ${
              isActive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`
          }
        >
          <span className="text-lg" aria-hidden="true">
            {item.icon}
          </span>
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
