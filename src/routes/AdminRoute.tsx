import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useUserProfile } from '../hooks/useUserProfile'
import { LoadingScreen } from '../components/LoadingScreen'

/**
 * Gates the admin surface on `users/{uid}.role === 'admin'` — nested inside
 * ProtectedRoute in App.tsx, so it only ever runs for an already-signed-in
 * user. There's deliberately no separate "Admin Login" page: `role` is a
 * plain field on the same users/{uid} doc every participant has, tamper-proof
 * by firestore.rules (a client can never self-promote — see the `create`/
 * `update` rules for users/{userId}), so the existing email/password Login
 * page IS the admin login; this route just decides what a signed-in user is
 * allowed to see afterward. A non-admin hitting /admin is bounced to Home
 * rather than shown a "forbidden" page — there's nothing about /admin worth
 * confirming exists to someone who can't use it.
 */
export function AdminRoute() {
  const { firebaseUser } = useAuth()
  const { user, loading } = useUserProfile(firebaseUser?.uid)

  if (loading) return <LoadingScreen />

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
