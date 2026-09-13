import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { LoadingScreen } from '../components/LoadingScreen'

/** Login/Register — an already-authenticated user is bounced to the Home page. */
export function PublicOnlyRoute() {
  const { firebaseUser, loading } = useAuth()

  if (loading) return <LoadingScreen />

  if (firebaseUser) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
