import { useState, type FormEvent } from 'react'
import { joinTeamByInviteCode } from '../services/teamService'
import { FormField } from './FormField'
import type { AppUser } from '../types'

interface JoinTeamFormProps {
  user: AppUser
  onJoined: (teamId: string) => void
}

/**
 * "Join Team" form — rejects (with a specific message from
 * joinTeamByInviteCode) an invalid code, a full team, or a user who's
 * already on a team.
 */
export function JoinTeamForm({ user, onJoined }: JoinTeamFormProps) {
  const [inviteCode, setInviteCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const teamId = await joinTeamByInviteCode(user.id, inviteCode, {
        name: user.name,
        profileImageUrl: user.profileImageUrl,
      })
      onJoined(teamId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join that team. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
    >
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Join a Team</h3>

      <FormField
        id="invite-code"
        label="Invite code"
        required
        maxLength={6}
        placeholder="e.g. AB23CD"
        value={inviteCode}
        onChange={(e) => setInviteCode(e.target.value)}
      />

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || inviteCode.trim().length === 0}
        className="rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
      >
        {submitting ? 'Joining…' : 'Join Team'}
      </button>
    </form>
  )
}
