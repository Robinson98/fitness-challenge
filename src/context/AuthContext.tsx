import { useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../firebase/config'
import { MOCK_USER } from '../data/mockData'
import { AuthContext } from '../hooks/useAuth'

/**
 * A minimal stand-in for a Firebase `User` so the rest of the app (which
 * only ever reads `.uid`/`.email`/`.displayName`) can't tell the difference.
 * Only used when Firebase isn't configured yet — see isFirebaseConfigured.
 */
const DEMO_FIREBASE_USER = {
  uid: MOCK_USER.id,
  email: MOCK_USER.email,
  displayName: MOCK_USER.name,
} as FirebaseUser

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(
    isFirebaseConfigured ? null : DEMO_FIREBASE_USER,
  )
  const [loading, setLoading] = useState(isFirebaseConfigured)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // Demo mode: skip Firebase entirely rather than let onAuthStateChanged
      // hit the network with a placeholder API key and throw invalid-api-key.
      return
    }

    // Firebase Auth persists the session (browserLocalPersistence by
    // default) and replays it here on reload, so this is the single source
    // of truth for "is anyone logged in" across the app.
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user)
      setLoading(false)
    })
    return unsubscribe
  }, [])

  return (
    <AuthContext.Provider value={{ firebaseUser, loading }}>
      {children}
    </AuthContext.Provider>
  )
}
