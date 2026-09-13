import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useUserProfile } from '../hooks/useUserProfile'
import { useTeam } from '../hooks/useTeam'
import { useParticipant } from '../hooks/useParticipant'
import { useChallenge } from '../hooks/useChallenge'
import { updateUser } from '../services/userService'
import { updateParticipantGoals, updateParticipantName } from '../services/participantService'
import { formatDate } from '../utils/formatDate'
import { FormField, FormSelect } from '../components/FormField'
import { LoadingScreen } from '../components/LoadingScreen'
import type { Gender } from '../types'

const GENDER_LABELS: Record<Gender, string> = {
  male: 'Male',
  female: 'Female',
  // other: 'Other',
  // prefer_not_to_say: 'Prefer not to say',
}

export function Profile() {
  const { firebaseUser } = useAuth()
  const uid = firebaseUser?.uid

  const { user, loading: userLoading } = useUserProfile(uid)
  const { participant, loading: participantLoading } = useParticipant(uid)
  const { challenge, loading: challengeLoading } = useChallenge(user?.challengeId)
  const { team, loading: teamLoading } = useTeam(user?.teamId ?? undefined)

  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [gender, setGender] = useState<Gender>('male')
  const [age, setAge] = useState('')
  const [height, setHeight] = useState('')
  const [targetWeight, setTargetWeight] = useState('')
  const [targetBodyFat, setTargetBodyFat] = useState('')
  const [targetMuscleMass, setTargetMuscleMass] = useState('')
  const [targetVisceralFat, setTargetVisceralFat] = useState('')

  // Reset the edit form from live data whenever it (re)loads or edit mode opens.
  useEffect(() => {
    if (!isEditing) {
      if (user) {
        setName(user.name)
        setGender(user.gender)
        setAge(String(user.age))
        setHeight(String(user.height))
      }
      if (participant) {
        setTargetWeight(String(participant.targetWeight))
        setTargetBodyFat(String(participant.targetBodyFat))
        setTargetMuscleMass(String(participant.targetMuscleMass))
        setTargetVisceralFat(String(participant.targetVisceralFat))
      }
    }
  }, [user, participant, isEditing])

  if (userLoading || participantLoading || challengeLoading || teamLoading) {
    return <LoadingScreen />
  }

  if (!user || !participant) {
    return null
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!uid) return
    setSaving(true)
    setError(null)
    try {
      await updateUser(uid, { name, gender, age: Number(age), height: Number(height) })
      // Keeps participants/{userId}.name in sync with the name just saved
      // above — see the Participant type's doc comment for why that
      // denormalization exists (users/{userId} is owner+admin-only, so
      // it's the only field of this user's identity visible to anyone else).
      await updateParticipantName(uid, name)
      await updateParticipantGoals(uid, {
        targetWeight: Number(targetWeight),
        targetBodyFat: Number(targetBodyFat),
        targetMuscleMass: Number(targetMuscleMass),
        targetVisceralFat: Number(targetVisceralFat),
      })
      setIsEditing(false)
    } catch {
      setError('Could not save your changes. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 p-4">
      <section className="flex items-center gap-4">
        <div
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xl font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          aria-hidden="true"
        >
          {user.profileImageUrl ? (
            <img
              src={user.profileImageUrl}
              alt=""
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            user.name.charAt(0).toUpperCase()
          )}
        </div>
        <div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-50">{user.name}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
        </div>
      </section>

      {isEditing ? (
        <form onSubmit={handleSave} className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
              Personal information
            </legend>
            <FormField id="name" label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
            <FormSelect
              id="gender"
              label="Gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
            >
              {Object.entries(GENDER_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </FormSelect>
            <div className="grid grid-cols-2 gap-3">
              <FormField
                id="age"
                label="Age"
                type="number"
                min={13}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
              <FormField
                id="height"
                label="Height (cm)"
                type="number"
                min={100}
                max={250}
                required
                value={height}
                onChange={(e) => setHeight(e.target.value)}
              />
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
              My goals
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <FormField
                id="targetWeight"
                label="Target weight (kg)"
                type="number"
                step="0.1"
                required
                value={targetWeight}
                onChange={(e) => setTargetWeight(e.target.value)}
              />
              <FormField
                id="targetBodyFat"
                label="Target body fat (%)"
                type="number"
                step="0.1"
                required
                value={targetBodyFat}
                onChange={(e) => setTargetBodyFat(e.target.value)}
              />
              <FormField
                id="targetMuscleMass"
                label="Target muscle mass (kg)"
                type="number"
                step="0.1"
                required
                value={targetMuscleMass}
                onChange={(e) => setTargetMuscleMass(e.target.value)}
              />
              <FormField
                id="targetVisceralFat"
                label="Target visceral fat"
                type="number"
                step="0.1"
                required
                value={targetVisceralFat}
                onChange={(e) => setTargetVisceralFat(e.target.value)}
              />
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => setIsEditing(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      ) : (
        <>
          <InfoSection title="Personal information">
            <InfoRow label="Gender" value={GENDER_LABELS[user.gender]} />
            <InfoRow label="Age" value={`${user.age} years`} />
            <InfoRow label="Height" value={`${user.height} cm`} />
          </InfoSection>

          {challenge && (
            <InfoSection title="Challenge information">
              <InfoRow label="Challenge" value={challenge.name} />
              <InfoRow label="Start date" value={formatDate(challenge.startDate)} />
              <InfoRow label="End date" value={formatDate(challenge.endDate)} />
              <InfoRow label="Team" value={team?.name || "Not assigned yet"} />
            </InfoSection>
          )}

          <InfoSection title="My goals">
            <InfoRow label="Target weight" value={`${participant.targetWeight.toFixed(1)} kg`} />
            <InfoRow label="Target body fat" value={`${participant.targetBodyFat.toFixed(1)}%`} />
            <InfoRow
              label="Target muscle mass"
              value={`${participant.targetMuscleMass.toFixed(1)} kg`}
            />
            <InfoRow
              label="Target visceral fat"
              value={participant.targetVisceralFat.toFixed(1)}
            />
          </InfoSection>

          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            Edit profile &amp; goals
          </button>
        </>
      )}
    </div>
  )
}

function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</h3>
      <dl className="flex flex-col gap-2">{children}</dl>
    </section>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="font-medium text-slate-900 dark:text-slate-50">{value}</dd>
    </div>
  )
}
