import { useEffect, useState } from 'react'
import { subscribeToUser } from '../services/userService'
import { isFirebaseConfigured } from '../firebase/config'
import { MOCK_USER } from '../data/mockData'
import type { AppUser } from '../types'

export interface UseUserProfileResult {
  user: AppUser | null
  loading: boolean
  error: string | null
}

/**
 * Live-subscribes to the current user's profile doc. If the doc genuinely
 * doesn't exist yet (e.g. Firestore hasn't been seeded), falls back to the
 * bundled demo profile so the app is still demonstrable out of the box.
 */
export function useUserProfile(userId: string | undefined): UseUserProfileResult {
  const [user, setUser] = useState<AppUser | null>(null)
  const [isFetching, setIsFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // ProtectedRoute only renders its children once auth has resolved to a
    // real user, so userId is expected to always be defined here in
    // practice; the guard is defensive only, not a state we need to fetch for.
    if (!userId) return

    if (!isFirebaseConfigured) {
      // Demo mode: skip Firestore entirely rather than let onSnapshot hang/
      // error against a placeholder project.
      setUser(MOCK_USER)
      setIsFetching(false)
      return
    }

    setIsFetching(true)
    setError(null)
    const unsubscribe = subscribeToUser(
      userId,
      (result) => {
        setUser(result ?? MOCK_USER)
        setIsFetching(false)
      },
      (err) => {
        setError(err.message)
        setIsFetching(false)
      },
    )
    return unsubscribe
  }, [userId])

  return { user, loading: userId ? isFetching : false, error }
}
