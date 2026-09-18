import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  where,
  type FirestoreError,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import type { NewTeam, Team, TeamMember } from '../types'

const TEAMS_COLLECTION = 'teams'
const MEMBERS_SUBCOLLECTION = 'members'

/**
 * Team Score / XP is deliberately NOT a field anywhere in this file or in
 * `teams/{teamId}` — see src/utils/teamScore.ts and useTeamScore, which
 * always recompute it live from missionCompletions. There's nothing here
 * for a participant to tamper with because it's never stored.
 */
export const MAX_TEAM_MEMBERS = 4

const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O/1/I/L — easy to read and type
const INVITE_CODE_LENGTH = 6
const MAX_INVITE_CODE_ATTEMPTS = 5

function teamRef(teamId: string) {
  return doc(db, TEAMS_COLLECTION, teamId)
}

function memberRef(teamId: string, userId: string) {
  return doc(db, TEAMS_COLLECTION, teamId, MEMBERS_SUBCOLLECTION, userId)
}

function userRef(userId: string) {
  return doc(db, 'users', userId)
}

function randomInviteCode(): string {
  let code = ''
  for (let i = 0; i < INVITE_CODE_LENGTH; i++) {
    code += INVITE_CODE_ALPHABET[Math.floor(Math.random() * INVITE_CODE_ALPHABET.length)]
  }
  return code
}

/** Finds a not-yet-used invite code. A collision is astronomically unlikely
 *  (32^6 ≈ 1 billion combinations for a challenge with a few hundred
 *  participants) but checked for, rather than assumed. */
async function generateUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < MAX_INVITE_CODE_ATTEMPTS; attempt++) {
    const candidate = randomInviteCode()
    const collision = await getDocs(
      query(collection(db, TEAMS_COLLECTION), where('inviteCode', '==', candidate)),
    )
    if (collision.empty) return candidate
  }
  throw new Error('Could not generate a unique invite code — please try again.')
}

/**
 * Creates a new team and makes the creator its captain, atomically:
 *  - teams/{teamId} (memberCount 1)
 *  - teams/{teamId}/members/{uid} (role: captain)
 *  - users/{uid}.teamId
 *
 * All three succeed or none do (a Firestore transaction). firestore.rules
 * independently validates each of those three writes too — rules can't see
 * sibling writes within the same transaction, so each one has to be safe on
 * its own merits, not just "trust the client did all three together".
 */
export async function createTeam(
  userId: string,
  team: Pick<NewTeam, 'name' | 'challengeId'>,
  captain: Pick<TeamMember, 'name' | 'profileImageUrl'>,
): Promise<string> {
  const inviteCode = await generateUniqueInviteCode()
  const newTeamRef = doc(collection(db, TEAMS_COLLECTION))
  const now = Date.now()

  await runTransaction(db, async (tx) => {
    const userSnap = await tx.get(userRef(userId))
    if (userSnap.data()?.teamId) {
      throw new Error("You're already on a team.")
    }

    tx.set(newTeamRef, {
      name: team.name,
      challengeId: team.challengeId,
      captainId: userId,
      inviteCode,
      memberCount: 1,
      createdAt: now,
      updatedAt: now,
    })
    tx.set(memberRef(newTeamRef.id, userId), {
      userId,
      name: captain.name,
      profileImageUrl: captain.profileImageUrl,
      role: 'captain',
      joinedAt: now,
    })
    tx.update(userRef(userId), { teamId: newTeamRef.id, updatedAt: now })
  })

  return newTeamRef.id
}

/**
 * Joins a team by invite code, atomically:
 *  - teams/{teamId}.memberCount += 1
 *  - teams/{teamId}/members/{uid} (role: member)
 *  - users/{uid}.teamId
 *
 * Rejects if the code doesn't match a team, the team is already full, or the
 * user already belongs to a team — the same three checks firestore.rules
 * enforces server-side, so a client that skipped this function entirely
 * couldn't get further than it does.
 */
export async function joinTeamByInviteCode(
  userId: string,
  inviteCode: string,
  member: Pick<TeamMember, 'name' | 'profileImageUrl'>,
): Promise<string> {
  const normalizedCode = inviteCode.trim().toUpperCase()
  const matches = await getDocs(
    query(collection(db, TEAMS_COLLECTION), where('inviteCode', '==', normalizedCode)),
  )
  if (matches.empty) {
    throw new Error('Invalid invite code.')
  }
  const teamId = matches.docs[0].id

  await runTransaction(db, async (tx) => {
    const [teamSnap, userSnap] = await Promise.all([
      tx.get(teamRef(teamId)),
      tx.get(userRef(userId)),
    ])
    const teamData = teamSnap.data()
    if (!teamData) throw new Error('That team no longer exists.')
    if (userSnap.data()?.teamId) throw new Error("You're already on a team.")
    if (teamData.memberCount >= MAX_TEAM_MEMBERS) {
      throw new Error('This team is already full.')
    }

    const now = Date.now()
    tx.set(memberRef(teamId, userId), {
      userId,
      name: member.name,
      profileImageUrl: member.profileImageUrl,
      role: 'member',
      joinedAt: now,
    })
    tx.update(teamRef(teamId), { memberCount: teamData.memberCount + 1, updatedAt: now })
    tx.update(userRef(userId), { teamId, updatedAt: now })
  })

  return teamId
}

/**
 * One-off (non-live) fetch of every team in a given challenge — used by
 * missionShortlistService.ts for its team-name lookup (the same
 * getAllXForChallenge pattern as measurementService.ts/participantService.ts).
 * Globally readable — teams/{teamId}'s own doc already is (see
 * firestore.rules) — so this needed no rule change.
 */
export async function getAllTeamsForChallenge(challengeId: string): Promise<Team[]> {
  const snap = await getDocs(
    query(collection(db, TEAMS_COLLECTION), where('challengeId', '==', challengeId)),
  )
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Team)
}

/** Live-subscribes to a team's own doc. */
export function subscribeToTeam(
  teamId: string,
  onChange: (team: Team | null) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  return onSnapshot(
    teamRef(teamId),
    (snap) => onChange(snap.exists() ? ({ id: snap.id, ...snap.data() } as Team) : null),
    onError,
  )
}

/** One-off (non-live) fetch of a single team's member roster — used by
 *  leaderboardService.ts to build a userId -> teamId map for the Team XP
 *  leaderboard's per-team grouping. Prefer subscribeToTeamMembers from a
 *  component so the UI stays in sync. */
export async function getTeamMembers(teamId: string): Promise<TeamMember[]> {
  const snap = await getDocs(collection(db, TEAMS_COLLECTION, teamId, MEMBERS_SUBCOLLECTION))
  return snap.docs.map((d) => d.data() as TeamMember)
}

/** Live-subscribes to a team's member roster. */
export function subscribeToTeamMembers(
  teamId: string,
  onChange: (members: TeamMember[]) => void,
  onError?: (error: FirestoreError) => void,
): () => void {
  return onSnapshot(
    collection(db, TEAMS_COLLECTION, teamId, MEMBERS_SUBCOLLECTION),
    (snap) => onChange(snap.docs.map((d) => d.data() as TeamMember)),
    onError,
  )
}
