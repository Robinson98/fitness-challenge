import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  verifyPasswordResetCode,
  type User as FirebaseUser,
} from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../firebase/config'

const NOT_CONFIGURED_MESSAGE =
  "Firebase isn't configured yet — copy .env.example to .env and fill in your " +
  'Firebase project config to enable real sign-in.'

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<FirebaseUser> {
  if (!isFirebaseConfigured) throw new Error(NOT_CONFIGURED_MESSAGE)
  const credential = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(credential.user, { displayName })
  return credential.user
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<FirebaseUser> {
  if (!isFirebaseConfigured) throw new Error(NOT_CONFIGURED_MESSAGE)
  const credential = await signInWithEmailAndPassword(auth, email, password)
  return credential.user
}

export async function signOutUser(): Promise<void> {
  if (!isFirebaseConfigured) return // nothing to sign out of in demo mode
  await signOut(auth)
}

/**
 * Sends Firebase Auth's built-in password reset email. `handleCodeInApp`
 * points the link straight at our own `/reset-password` route (with
 * `mode`/`oobCode` query params attached) instead of Firebase's generic
 * hosted reset page, so ResetPassword.tsx can render our own UI for it.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  if (!isFirebaseConfigured) throw new Error(NOT_CONFIGURED_MESSAGE)
  await sendPasswordResetEmail(auth, email, {
    url: `${window.location.origin}/reset-password`,
    handleCodeInApp: true,
  })
}

/** Validates a password-reset `oobCode` from the email link and returns the account email it's for. */
export async function verifyPasswordResetOobCode(oobCode: string): Promise<string> {
  if (!isFirebaseConfigured) throw new Error(NOT_CONFIGURED_MESSAGE)
  return verifyPasswordResetCode(auth, oobCode)
}

/** Completes a password reset — Firebase validates the `oobCode` server-side and stores only the new password's hash. */
export async function completePasswordReset(oobCode: string, newPassword: string): Promise<void> {
  if (!isFirebaseConfigured) throw new Error(NOT_CONFIGURED_MESSAGE)
  await confirmPasswordReset(auth, oobCode, newPassword)
}
