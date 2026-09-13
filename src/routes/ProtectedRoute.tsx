import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { LoadingScreen } from '../components/LoadingScreen'

/** Only authenticated users may reach the routes nested under this one. */
export function ProtectedRoute() {
  const { firebaseUser, loading } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingScreen />

  if (!firebaseUser) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}
