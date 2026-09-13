import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useUserProfile } from '../hooks/useUserProfile'
import { useTeam } from '../hooks/useTeam'
import { useTeamMembers } from '../hooks/useTeamMembers'
import { useTeamScore } from '../hooks/useTeamScore'
import { MAX_TEAM_MEMBERS } from '../services/teamService'
import { LoadingScreen } from '../components/LoadingScreen'
import { EmptyState } from '../components/EmptyState'
import { CreateTeamForm } from '../components/CreateTeamForm'
import { JoinTeamForm } from '../components/JoinTeamForm'
import { TeamMemberCard } from '../components/TeamMemberCard'

type EntryMode = 'create' | 'join' | null

export function Team() {
  const { firebaseUser } = useAuth()
  const uid = firebaseUser?.uid
  const { user, loading: userLoading } = useUserProfile(uid)

  const { team, loading: teamLoading } = useTeam(user?.teamId ?? undefined)
  const { members, loading: membersLoading } = useTeamMembers(user?.teamId ?? undefined)
  const memberIds = members.map((m) => m.userId)
  // useTeamScore is itself a hook — it already re-subscribes and recomputes
  // internally whenever memberIds/challengeId change (see its own
  // useEffect/useMemo), so it's called directly here, not wrapped in
  // another effect (that's an invalid hook call — hooks can only be called
  // from a component/hook body, never from inside a callback like this).
  const {
    memberScores,
    teamXP,
    loading: scoreLoading,
  } = useTeamScore(memberIds, user?.challengeId)

  const [mode, setMode] = useState<EntryMode>(null)
  const [copied, setCopied] = useState(false)

  if (userLoading) {
    return <LoadingScreen />
  }

  if (!user) {
    return (
      <div className="p-4">
        <EmptyState
          title="Nothing to show yet"
          description="Finish setting up your profile to see your team."
        />
      </div>
    )
  }

  if (!user.teamId) {
    return (
      <div className="flex flex-col gap-5 p-4">
        {mode === null && (
          <>
            <EmptyState
              icon="🏳️"
              title="You're not on a team yet"
              description="Create a team or join one with an invite code to start earning Team XP together."
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setMode('create')}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Create Team
              </button>
              <button
                type="button"
                onClick={() => setMode('join')}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
              >
                Join Team
              </button>
            </div>
          </>
        )}

        {mode === 'create' && (
          <>
            <CreateTeamForm user={user} onCreated={() => setMode(null)} />
            <button
              type="button"
              onClick={() => setMode(null)}
              className="text-sm font-medium text-slate-500 hover:underline dark:text-slate-400"
            >
              Back
            </button>
          </>
        )}

        {mode === 'join' && (
          <>
            <JoinTeamForm user={user} onJoined={() => setMode(null)} />
            <button
              type="button"
              onClick={() => setMode(null)}
              className="text-sm font-medium text-slate-500 hover:underline dark:text-slate-400"
            >
              Back
            </button>
          </>
        )}
      </div>
    )
  }

  if (teamLoading || membersLoading) {
    return <LoadingScreen />
  }

  if (!team) {
    return (
      <div className="p-4">
        <EmptyState title="Team not found" description="This team may have been removed." />
      </div>
    )
  }

  // Captured as a local so the closure below doesn't need `team` (TS can't
  // carry the `!team` narrowing above across a nested function boundary).
  const inviteCode = team.inviteCode

  async function handleCopyInviteCode() {
    try {
      await navigator.clipboard.writeText(inviteCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API can be unavailable (older browsers, insecure context)
      // — fail silently, the code is still visible to copy by hand.
    }
  }

  const sortedMembers = [...members].sort((a, b) =>
    a.role === b.role ? 0 : a.role === 'captain' ? -1 : 1,
  )

  return (
    <div className="flex flex-col gap-5 p-4">
      <section className="rounded-2xl bg-emerald-600 p-5 text-white shadow-sm">
        <p className="text-sm font-medium text-emerald-100">{team.name}</p>
        <h2 className="mt-1 text-3xl font-bold">{teamXP} XP</h2>
        <p className="mt-1 text-sm text-emerald-50">
          {members.length}/{MAX_TEAM_MEMBERS} Members
        </p>
      </section>

      <section className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Invite code</p>
          <p className="font-mono text-lg font-semibold tracking-widest text-slate-900 dark:text-slate-50">
            {team.inviteCode}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyInviteCode()}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Members</h3>
        {scoreLoading ? (
          <LoadingScreen />
        ) : (
          sortedMembers.map((member) => (
            <TeamMemberCard
              key={member.userId}
              member={member}
              score={memberScores.get(member.userId)}
              isCurrentUser={member.userId === user.id}
            />
          ))
        )}
      </section>
    </div>
  )
}
