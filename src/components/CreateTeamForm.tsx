import { useState, type FormEvent } from 'react'
import { createTeam } from '../services/teamService'
import { FormField } from './FormField'
import type { AppUser } from '../types'

interface CreateTeamFormProps {
  user: AppUser
  onCreated: (teamId: string) => void
}

/** "Create Team" form — the creator automatically becomes captain (see
 *  createTeam in src/services/teamService.ts). */
export function CreateTeamForm({ user, onCreated }: CreateTeamFormProps) {
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const teamId = await createTeam(
        user.id,
        { name: name.trim(), challengeId: user.challengeId },
        { name: user.name, profileImageUrl: user.profileImageUrl },
      )
      onCreated(teamId)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not create your team. Please try again.',
      )
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
    >
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Create a Team</h3>

      <FormField
        id="team-name"
        label="Team name"
        required
        maxLength={40}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || name.trim().length === 0}
        className="rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
      >
        {submitting ? 'Creating…' : 'Create Team'}
      </button>
    </form>
  )
}
