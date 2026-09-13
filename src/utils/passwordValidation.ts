/**
 * Strong-password rules for Registration. Each requirement is an independent
 * predicate so the UI can render live per-requirement feedback (a checklist)
 * rather than just a single pass/fail message.
 */
export interface PasswordRequirement {
  key: string
  label: string
  test: (password: string) => boolean
}

export const PASSWORD_REQUIREMENTS: PasswordRequirement[] = [
  { key: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { key: 'uppercase', label: 'Uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { key: 'lowercase', label: 'Lowercase letter', test: (p) => /[a-z]/.test(p) },
  { key: 'number', label: 'Number', test: (p) => /[0-9]/.test(p) },
  { key: 'special', label: 'Special character', test: (p) => /[^A-Za-z0-9]/.test(p) },
]

/** True once every requirement in {@link PASSWORD_REQUIREMENTS} is met. */
export function isPasswordStrong(password: string): boolean {
  return PASSWORD_REQUIREMENTS.every((requirement) => requirement.test(password))
}
