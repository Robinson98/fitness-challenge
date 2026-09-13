import { createContext, useContext } from 'react'
import type { User as FirebaseUser } from 'firebase/auth'

export interface AuthContextValue {
  firebaseUser: FirebaseUser | null
  /** True until Firebase has resolved the initial persisted auth state. */
  loading: boolean
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
