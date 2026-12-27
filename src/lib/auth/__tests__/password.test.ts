import { describe, expect, it } from 'vitest'
import { externalProvidersOnly, validatePassword, validatePasswordChange } from '../password'

describe('validatePassword', () => {
  it('requires at least 8 characters', () => {
    expect(validatePassword('')).toBe('Password is required')
    expect(validatePassword('1234567')).toBe('Must be at least 8 characters')
    expect(validatePassword('12345678')).toBeNull()
  })
})

describe('validatePasswordChange', () => {
  it('accepts a valid change', () => {
    expect(validatePasswordChange('old-pass', 'new-password', 'new-password'))
      .toEqual({ current: null, next: null, confirm: null })
  })

  it('does not apply the length rule to the current password', () => {
    expect(validatePasswordChange('short', 'new-password', 'new-password').current).toBeNull()
  })

  it('flags missing, short, reused and mismatched values', () => {
    expect(validatePasswordChange('', 'new-password', 'new-password').current).toBeTruthy()
    expect(validatePasswordChange('old-pass', 'short', 'short').next).toBe('Must be at least 8 characters')
    expect(validatePasswordChange('same-password', 'same-password', 'same-password').next).toMatch(/different/)
    expect(validatePasswordChange('old-pass', 'new-password', 'other').confirm).toBe('Passwords do not match')
  })
})

describe('externalProvidersOnly', () => {
  it('names the provider for Google/GitHub-only accounts', () => {
    expect(externalProvidersOnly({ app_metadata: { provider: 'google', providers: ['google'] } })).toEqual(['Google'])
    expect(externalProvidersOnly({ app_metadata: { provider: 'github' } })).toEqual(['GitHub'])
  })

  it('returns null when the account has an email sign-in', () => {
    expect(externalProvidersOnly({ app_metadata: { provider: 'email', providers: ['email', 'google'] } })).toBeNull()
    expect(externalProvidersOnly({ app_metadata: {} })).toBeNull()
  })
})
