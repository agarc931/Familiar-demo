import type { User } from '@supabase/supabase-js'

/** The one password rule, shared by sign-in/up, reset, and change password. */
export function validatePassword(v: string): string | null {
  if (!v) return 'Password is required'
  if (v.length < 8) return 'Must be at least 8 characters'
  return null
}

export function validatePasswordChange(current: string, next: string, confirm: string) {
  return {
    // Only checked for presence: the server decides whether it's right.
    current: current ? null : 'Enter your current password',
    next: validatePassword(next) ?? (next === current ? 'Choose a password different from your current one' : null),
    confirm: !confirm ? 'Please confirm your password' : confirm !== next ? 'Passwords do not match' : null,
  }
}

const PROVIDER_LABELS: Record<string, string> = { google: 'Google', github: 'GitHub' }

/**
 * Names of the outside providers an account signs in with, or null if it
 * has an email/password sign-in (even alongside a provider).
 */
export function externalProvidersOnly(user: Pick<User, 'app_metadata'>): string[] | null {
  const { providers, provider } = user.app_metadata
  const all: string[] = providers?.length ? providers : provider ? [provider] : []
  if (all.length === 0 || all.includes('email')) return null
  return all.map(p => PROVIDER_LABELS[p] ?? p)
}
