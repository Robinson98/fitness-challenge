// export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say'
export type Gender = 'male' | 'female'

/** users/{userId} */
export interface AppUser {
  /** Convenience copy of the doc id (added at read time, not stored twice). */
  id: string
  /** Firebase Auth UID. Stored redundantly with the doc id so security rules
   *  and any future collection-group query can check ownership without a
   *  lookup. Immutable after creation — see firestore.rules. */
  uid: string
  name: string
  email: string
  gender: Gender
  age: number
  /** Height in centimeters. */
  height: number
  profileImageUrl: string | null
  challengeId: string
  /** Reserved for the future Team/Community feature. */
  teamId: string | null
  role: 'participant' | 'admin'
  createdAt: number
  updatedAt: number
}

export type NewAppUser = Omit<AppUser, 'id' | 'uid' | 'createdAt' | 'updatedAt'>

/** The subset of AppUser a participant is allowed to edit from My Profile.
 *  Notably excludes uid, role, challengeId, teamId, email — see requirement
 *  #10 in firestore.rules. */
export type EditableProfile = Pick<AppUser, 'name' | 'gender' | 'age' | 'height' | 'profileImageUrl'>
