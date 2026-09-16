import { Link } from 'react-router-dom'

/** Reached via the link in Firebase's password reset email (`?mode=resetPassword&oobCode=...`). */
export function ResetPasswordSuccessful() {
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
