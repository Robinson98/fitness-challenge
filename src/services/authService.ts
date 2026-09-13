import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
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
