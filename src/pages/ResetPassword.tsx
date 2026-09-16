import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { completePasswordReset, verifyPasswordResetOobCode } from '../services/authService'
import { toFriendlyAuthError } from '../utils/authErrors'
import { PasswordField } from '../components/FormField'
import { PASSWORD_REQUIREMENTS, isPasswordStrong } from '../utils/passwordValidation'

type CodeStatus = 'checking' | 'valid' | 'invalid'

/** Reached via the link in Firebase's password reset email (`?mode=resetPassword&oobCode=...`). */
export function ResetPassword() {
  const [searchParams] = useSearchParams()
  const oobCode = searchParams.get('oobCode')

  const [codeStatus, setCodeStatus] = useState<CodeStatus>(oobCode ? 'checking' : 'invalid')
  const [codeError, setCodeError] = useState<string | null>(
    oobCode ? null : 'This password reset link is missing or malformed. Please request a new one.',
  )

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(true)

  const passwordValid = isPasswordStrong(password)
  const passwordsMatch = password === confirmPassword
  const showPasswordMismatch = confirmPassword.length > 0 && !passwordsMatch
  const canSubmit = passwordValid && passwordsMatch

  useEffect(() => {
    if (!oobCode) return
    verifyPasswordResetOobCode(oobCode)
      .then(() => setCodeStatus('valid'))
      .catch((err) => {
        setCodeStatus('invalid')
        setCodeError(toFriendlyAuthError(err))
      })
  }, [oobCode])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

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
      await completePasswordReset(oobCode!, password)
      setDone(true)
    } catch (err) {
      setError(toFriendlyAuthError(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          Your password has been reset successfully.
        </p>
        <Link
          to="/login"
          className="mt-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          Back to Login
        </Link>
      </div>
    )
  }

  if (codeStatus === 'checking') {
    return <p className="text-center text-sm text-slate-500 dark:text-slate-400">Verifying reset link…</p>
  }

  if (codeStatus === 'invalid') {
    return (
      <div className="flex flex-col gap-4 text-center">
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {codeError}
        </p>
        <Link to="/forgot-password" className="font-medium text-emerald-600 dark:text-emerald-400">
          Request a new reset link
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <PasswordField
        id="password"
        label="New Password"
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
                  met ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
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
        {submitting ? 'Resetting…' : 'Reset Password'}
      </button>
    </form>
  )
}
