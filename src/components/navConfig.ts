export interface NavItem {
  to: string
  label: string
  icon: string
}

/** Shared by BottomNav (mobile) and SideNav (desktop) so the two never drift. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: '🏠' },
  { to: '/mission', label: 'Mission', icon: '🎯' },
  { to: '/team', label: 'Team', icon: '🤝' },
  { to: '/progress', label: 'My Progress', icon: '📊' },
  { to: '/profile', label: 'My Profile', icon: '👤' },
]
