import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

// All values come from .env (see .env.example). Vite only exposes env vars
// prefixed with VITE_ to client code, and never commit a real .env file.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

/**
 * False until real Firebase project config is present in .env. `getAuth`/
 * `getFirestore` below are safe to call either way (they don't hit the
 * network by themselves) — but actually *using* auth/db without real config
 * throws `auth/invalid-api-key` or hangs on Firestore calls, so every call
 * site that touches them (AuthContext, the `use*` data hooks) checks this
 * flag first and falls back to demo data instead.
 */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId,
)

if (!isFirebaseConfigured) {
  // Loud but non-fatal: lets the app boot for UI development in demo mode
  // even before a real Firebase project is wired up in .env.
  console.warn(
    '[firebase] Not configured (VITE_FIREBASE_API_KEY/PROJECT_ID missing) — ' +
      'running in demo mode against mock data. Copy .env.example to .env and ' +
      'fill in your Firebase project config to enable real Auth/Firestore.',
  )
}

export const firebaseApp = initializeApp(firebaseConfig)
export const auth = getAuth(firebaseApp)
export const db = getFirestore(firebaseApp)
export const storage = getStorage(firebaseApp)
