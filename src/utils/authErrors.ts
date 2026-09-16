import { FirebaseError } from 'firebase/app'

/** Maps Firebase Auth error codes to copy a participant can actually act on. */
export function toFriendlyAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-email':
        return 'That email address looks invalid.'
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Incorrect email or password.'
      case 'auth/email-already-in-use':
        return 'An account with that email already exists — try logging in instead.'
      case 'auth/weak-password':
        return 'Password does not meet the minimum strength requirements.'
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.'
      case 'auth/expired-action-code':
        return 'This password reset link has expired. Please request a new one.'
      case 'auth/invalid-action-code':
        return 'This password reset link is invalid or has already been used. Please request a new one.'
      case 'auth/user-disabled':
        return 'This account has been disabled. Please contact support.'
      default:
        return 'Something went wrong. Please try again.'
    }
  }
  if (error instanceof Error) return error.message
  return 'Something went wrong. Please try again.'
}
