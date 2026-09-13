import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerWithEmail } from '../services/authService'
import { createUser } from '../services/userService'
import { createParticipant } from '../services/participantService'
import { toFriendlyAuthError } from '../utils/authErrors'
import { DEFAULT_CHALLENGE_ID } from '../data/constants'
import { FormField, FormSelect, PasswordField } from '../components/FormField'
import { PASSWORD_REQUIREMENTS, isPasswordStrong } from '../utils/passwordValidation'
import type { Gender } from '../types'

/**
 * V1 has no separate "log a baseline measurement" flow, so registration is
 * the one place a participant's starting values and goals get captured —
 * see the plan's "Registration → data model" note.
 */
export function Register() {
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [gender, setGender] = useState<Gender>('male')
  const [age, setAge] = useState('')
  const [height, setHeight] = useState('')

  const [startingWeight, setStartingWeight] = useState('')
  const [startingBodyFat, setStartingBodyFat] = useState('')
  const [startingMuscleMass, setStartingMuscleMass] = useState('')
  const [startingVisceralFat, setStartingVisceralFat] = useState('')

  const [targetWeight, setTargetWeight] = useState('')
  const [targetBodyFat, setTargetBodyFat] = useState('')
  const [targetMuscleMass, setTargetMuscleMass] = useState('')
  const [targetVisceralFat, setTargetVisceralFat] = useState('')

  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const passwordValid = isPasswordStrong(password)
  const passwordsMatch = password === confirmPassword
  const showPasswordMismatch = confirmPassword.length > 0 && !passwordsMatch
  const canSubmit = passwordValid && passwordsMatch

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    // Defensive re-check in addition to the disabled submit button — never
    // let a request reach Firebase Auth with a password that fails our own
    // strength rules or a mismatched confirmation.
    if (!passwordValid) {
      setError('Password does not meet the requirements below.')
      return
    }
    if (!passwordsMatch) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const firebaseUser = await registerWithEmail(email, password, name)

      await createUser(firebaseUser.uid, {
        name,
        email,
        gender,
        age: Number(age),
        height: Number(height),
        profileImageUrl: null,
        challengeId: DEFAULT_CHALLENGE_ID,
        teamId: null,
        role: 'participant',
      })

      await createParticipant(firebaseUser.uid, {
        name,
        challengeId: DEFAULT_CHALLENGE_ID,
        startingWeight: Number(startingWeight),
        startingBodyFat: Number(startingBodyFat),
        startingMuscleMass: Number(startingMuscleMass),
        startingVisceralFat: Number(startingVisceralFat),
        targetWeight: Number(targetWeight),
        targetBodyFat: Number(targetBodyFat),
        targetMuscleMass: Number(targetMuscleMass),
        targetVisceralFat: Number(targetVisceralFat),
      })

      navigate('/', { replace: true })
    } catch (err) {
      setError(toFriendlyAuthError(err))
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
          Account
        </legend>
        <FormField id="name" label="Full name" required value={name} onChange={(e) => setName(e.target.value)} />
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordField
          id="password"
          label="Password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="-mt-2">
          <p className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Password requirements:
          </p>
          <ul className="space-y-0.5 text-xs">
            {PASSWORD_REQUIREMENTS.map((requirement) => {
              const met = requirement.test(password)
              return (
                <li
                  key={requirement.key}
                  className={
                    met
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }
                >
                  {met ? '✓' : '○'} {requirement.label}
                </li>
              )
            })}
          </ul>
        </div>
        <PasswordField
          id="confirmPassword"
          label="Confirm Password"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        {showPasswordMismatch && (
          <p role="alert" className="-mt-2 text-xs text-red-600 dark:text-red-400">
            Passwords do not match.
          </p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
          About you
        </legend>
        <FormSelect
          id="gender"
          label="Gender"
          value={gender}
          onChange={(e) => setGender(e.target.value as Gender)}
        >
          {/* <option value="prefer_not_to_say">Prefer not to say</option> */}
          <option value="male">Male</option>
          <option value="female">Female</option>
          {/* <option value="other">Other</option> */}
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
          Starting measurements
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <FormField
            id="startingWeight"
            label="Weight (kg)"
            type="number"
            step="0.1"
            required
            value={startingWeight}
            onChange={(e) => setStartingWeight(e.target.value)}
          />
          <FormField
            id="startingBodyFat"
            label="Body fat (%)"
            type="number"
            step="0.1"
            required
            value={startingBodyFat}
            onChange={(e) => setStartingBodyFat(e.target.value)}
          />
          <FormField
            id="startingMuscleMass"
            label="Muscle mass (kg)"
            type="number"
            step="0.1"
            required
            value={startingMuscleMass}
            onChange={(e) => setStartingMuscleMass(e.target.value)}
          />
          <FormField
            id="startingVisceralFat"
            label="Visceral fat"
            type="number"
            step="0.1"
            required
            value={startingVisceralFat}
            onChange={(e) => setStartingVisceralFat(e.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
          Your goals
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <FormField
            id="targetWeight"
            label="Weight (kg)"
            type="number"
            step="0.1"
            required
            value={targetWeight}
            onChange={(e) => setTargetWeight(e.target.value)}
          />
          <FormField
            id="targetBodyFat"
            label="Body fat (%)"
            type="number"
            step="0.1"
            required
            value={targetBodyFat}
            onChange={(e) => setTargetBodyFat(e.target.value)}
          />
          <FormField
            id="targetMuscleMass"
            label="Muscle mass (kg)"
            type="number"
            step="0.1"
            required
            value={targetMuscleMass}
            onChange={(e) => setTargetMuscleMass(e.target.value)}
          />
          <FormField
            id="targetVisceralFat"
            label="Visceral fat"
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

      <button
        type="submit"
        disabled={submitting || !canSubmit}
        className="rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
      >
        {submitting ? 'Creating your account…' : 'Join the Challenge'}
      </button>

      <p className="text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-emerald-600 dark:text-emerald-400">
          Log In
        </Link>
      </p>
    </form>
  )
}
