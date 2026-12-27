'use client'

import { useState, useId, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  SparkleIcon, ArrowLeftIcon, EyeIcon, EyeOffIcon,
  SpinnerIcon, CheckCircleIcon, GoogleIcon, AppleIcon, GithubIcon,
} from '@/components/Icons'
import { createClient } from '@/lib/supabase/client'
import { validatePassword } from '@/lib/auth/password'
import { useAuth } from '@/components/AuthProvider'

// ── Utilities ────────────────────────────────────────────────

function validateEmail(v: string): string | null {
  if (!v) return 'Email is required'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Enter a valid email address'
  return null
}

function getStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  const map = [
    { label: 'Weak',   color: '#E5534B' },
    { label: 'Weak',   color: '#E5534B' },
    { label: 'Fair',   color: 'var(--amber)' },
    { label: 'Good',   color: 'var(--teal)' },
    { label: 'Strong', color: 'var(--teal)' },
  ]
  return { score, ...map[score] }
}

// ── Shared field components ──────────────────────────────────

interface FieldProps {
  label: string
  id: string
  type?: string
  value: string
  onChange: (v: string) => void
  error?: string | null
  autoComplete?: string
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  placeholder?: string
}

function Field({ label, id, type = 'text', value, onChange, error, autoComplete, inputMode, placeholder }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium" style={{ color: 'var(--text)' }}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        required
        aria-describedby={error ? `${id}-err` : undefined}
        aria-invalid={!!error}
        className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-colors border"
        style={{
          minHeight: 44,
          background: 'var(--bg-input)',
          color: 'var(--text)',
          borderColor: error ? '#E5534B' : 'var(--border)',
        }}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="text-xs" style={{ color: '#E5534B' }}>
          {error}
        </p>
      )}
    </div>
  )
}

interface PasswordFieldProps {
  label: string
  id: string
  value: string
  onChange: (v: string) => void
  error?: string | null
  autoComplete?: string
  showStrength?: boolean
}

function PasswordField({ label, id, value, onChange, error, autoComplete, showStrength }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const strength = showStrength ? getStrength(value) : null

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium" style={{ color: 'var(--text)' }}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          autoComplete={autoComplete}
          required
          aria-describedby={error ? `${id}-err` : undefined}
          aria-invalid={!!error}
          className="w-full rounded-xl px-4 py-3 pr-12 text-sm outline-none transition-colors border"
          style={{
            minHeight: 44,
            background: 'var(--bg-input)',
            color: 'var(--text)',
            borderColor: error ? '#E5534B' : 'var(--border)',
          }}
        />
        <button
          type="button"
          onClick={() => setVisible(v => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors"
          style={{ color: 'var(--text-muted)' }}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>

      {showStrength && value && strength && (
        <div className="flex items-center gap-2 mt-0.5">
          <div className="flex gap-1 flex-1">
            {[1, 2, 3, 4].map(i => (
              <div
                key={i}
                className="h-1 flex-1 rounded-full transition-all duration-300"
                style={{ background: i <= strength.score ? strength.color : 'var(--border)' }}
              />
            ))}
          </div>
          <span className="text-xs shrink-0 tabular-nums" style={{ color: strength.color }}>
            {strength.label}
          </span>
        </div>
      )}

      {error && (
        <p id={`${id}-err`} role="alert" className="text-xs" style={{ color: '#E5534B' }}>
          {error}
        </p>
      )}
    </div>
  )
}

// ── OAuth row ────────────────────────────────────────────────

type OAuthProvider = 'google' | 'github'

function OAuthRow({ onError }: { onError: (msg: string) => void }) {
  const [pending, setPending] = useState<OAuthProvider | null>(null)

  async function handleOAuth(provider: OAuthProvider) {
    setPending(provider)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      })
      if (error) {
        onError(error.message)
        setPending(null)
      }
      // On success the browser navigates away to the provider — nothing further to do here.
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setPending(null)
    }
  }

  return (
    <div>
      <div className="relative flex items-center gap-3 my-5">
        <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
        <span className="text-xs shrink-0" style={{ color: 'var(--text-muted)' }}>
          or continue with
        </span>
        <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {([
          ['google', 'Google', GoogleIcon],
          ['apple',  'Apple',  AppleIcon],
          ['github', 'GitHub', GithubIcon],
        ] as const).map(([provider, label, Icon]) => {
          const enabled = provider === 'google' || provider === 'github'
          return (
            <button
              key={label}
              type="button"
              title={enabled ? `Continue with ${label}` : `${label} sign-in — coming soon`}
              disabled={!enabled || pending !== null}
              onClick={enabled ? () => handleOAuth(provider) : undefined}
              className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium border transition-colors disabled:opacity-50 cursor-not-allowed"
              style={{ minHeight: 44, background: 'var(--bg-card)', color: 'var(--text)', borderColor: 'var(--border)' }}
            >
              {pending === provider
                ? <SpinnerIcon className="w-4 h-4 shrink-0 animate-spin" />
                : <Icon className="w-4 h-4 shrink-0" />}
              <span className="hidden sm:inline">{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Sign In form ─────────────────────────────────────────────

function SignInForm({ onForgotPassword }: { onForgotPassword: () => void }) {
  const emailId  = useId()
  const passId   = useId()
  const router   = useRouter()

  const [email,       setEmail]       = useState('')
  const [password,    setPassword]    = useState('')
  const [remember,    setRemember]    = useState(false)
  const [emailErr,    setEmailErr]    = useState<string | null>(null)
  const [passwordErr, setPasswordErr] = useState<string | null>(null)
  const [loading,     setLoading]     = useState(false)
  const [formMsg,     setFormMsg]     = useState<string | null>(null)

  function validate() {
    const eErr = validateEmail(email)
    const pErr = validatePassword(password)
    setEmailErr(eErr)
    setPasswordErr(pErr)
    return !eErr && !pErr
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormMsg(null)
    if (!validate()) return
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setFormMsg(error.message)
        setLoading(false)
        return
      }
      router.push('/home')
    } catch (err) {
      setFormMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Field
        id={emailId}
        label="Email"
        type="email"
        value={email}
        onChange={v => { setEmail(v); setEmailErr(null) }}
        error={emailErr}
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
      />

      <PasswordField
        id={passId}
        label="Password"
        value={password}
        onChange={v => { setPassword(v); setPasswordErr(null) }}
        error={passwordErr}
        autoComplete="current-password"
      />

      <div className="flex items-center justify-between gap-4">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={remember}
            onChange={e => setRemember(e.target.checked)}
            className="rounded"
            style={{ width: 16, height: 16, accentColor: 'var(--acc)' }}
          />
          <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Remember me</span>
        </label>
        <button
          type="button"
          onClick={onForgotPassword}
          className="text-sm shrink-0 transition-colors hover:underline"
          style={{ color: 'var(--acc)' }}
        >
          Forgot password?
        </button>
      </div>

      {formMsg && (
        <p role="status" className="text-xs px-3 py-2.5 rounded-lg" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
          {formMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-opacity disabled:opacity-70"
        style={{ minHeight: 44, background: 'var(--acc)', color: '#fff' }}
      >
        {loading
          ? <><SpinnerIcon className="w-4 h-4 animate-spin" />Signing in…</>
          : 'Sign in'}
      </button>

      <OAuthRow onError={setFormMsg} />
    </form>
  )
}

// ── Sign Up form ─────────────────────────────────────────────

function SignUpForm() {
  const emailId   = useId()
  const passId    = useId()
  const confirmId = useId()
  const router    = useRouter()

  const [email,       setEmail]       = useState('')
  const [password,    setPassword]    = useState('')
  const [confirm,     setConfirm]     = useState('')
  const [emailErr,    setEmailErr]    = useState<string | null>(null)
  const [passwordErr, setPasswordErr] = useState<string | null>(null)
  const [confirmErr,  setConfirmErr]  = useState<string | null>(null)
  const [loading,     setLoading]     = useState(false)
  const [formMsg,     setFormMsg]     = useState<string | null>(null)

  function validate() {
    const eErr = validateEmail(email)
    const pErr = validatePassword(password)
    const cErr = !confirm
      ? 'Please confirm your password'
      : confirm !== password
      ? 'Passwords do not match'
      : null
    setEmailErr(eErr)
    setPasswordErr(pErr)
    setConfirmErr(cErr)
    return !eErr && !pErr && !cErr
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormMsg(null)
    if (!validate()) return
    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) {
        setFormMsg(error.message)
        setLoading(false)
        return
      }
      if (data.session) {
        router.push('/home')
        return
      }
      setLoading(false)
      setFormMsg('Account created — check your email to confirm it before signing in.')
    } catch (err) {
      setFormMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Field
        id={emailId}
        label="Email"
        type="email"
        value={email}
        onChange={v => { setEmail(v); setEmailErr(null) }}
        error={emailErr}
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
      />

      <PasswordField
        id={passId}
        label="Password"
        value={password}
        onChange={v => { setPassword(v); setPasswordErr(null) }}
        error={passwordErr}
        autoComplete="new-password"
        showStrength
      />

      <PasswordField
        id={confirmId}
        label="Confirm password"
        value={confirm}
        onChange={v => { setConfirm(v); setConfirmErr(null) }}
        error={confirmErr}
        autoComplete="new-password"
      />

      {formMsg && (
        <p role="status" className="text-xs px-3 py-2.5 rounded-lg" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
          {formMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-opacity disabled:opacity-70"
        style={{ minHeight: 44, background: 'var(--acc)', color: '#fff' }}
      >
        {loading
          ? <><SpinnerIcon className="w-4 h-4 animate-spin" />Creating account…</>
          : 'Create account'}
      </button>

      <OAuthRow onError={setFormMsg} />

      <p className="text-xs text-center leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Familiar&apos;s Book of Shadows advisor is an AI system, not a human or a licensed professional.
      </p>

      <p className="text-xs text-center leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        See{' '}
        <Link href="/privacy" target="_blank" className="underline hover:opacity-80" style={{ color: 'var(--acc)' }}>how your data is used</Link>.
      </p>
    </form>
  )
}

// ── Forgot password form ──────────────────────────────────────

function ForgotPasswordForm({ onBack }: { onBack: () => void }) {
  const emailId = useId()
  const [email,    setEmail]    = useState('')
  const [emailErr, setEmailErr] = useState<string | null>(null)
  const [loading,  setLoading]  = useState(false)
  const [sent,     setSent]     = useState(false)
  const [formMsg,  setFormMsg]  = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormMsg(null)
    const err = validateEmail(email)
    setEmailErr(err)
    if (err) return
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      })
      if (error) {
        setFormMsg(error.message)
        setLoading(false)
        return
      }
      setLoading(false)
      setSent(true)
    } catch (err) {
      setFormMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-5 py-4 text-center">
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center"
          style={{ background: 'var(--teal-soft)' }}
        >
          <CheckCircleIcon className="w-7 h-7" style={{ color: 'var(--teal)' }} />
        </div>
        <div>
          <p className="font-semibold" style={{ color: 'var(--text)' }}>Check your inbox</p>
          <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            We sent a reset link to<br />
            <span className="font-medium" style={{ color: 'var(--text)' }}>{email}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm transition-colors hover:underline"
          style={{ color: 'var(--acc)' }}
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          Back to sign in
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Enter your email and we&apos;ll send you a link to reset your password.
      </p>

      <Field
        id={emailId}
        label="Email"
        type="email"
        value={email}
        onChange={v => { setEmail(v); setEmailErr(null) }}
        error={emailErr}
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
      />

      {formMsg && (
        <p role="status" className="text-xs px-3 py-2.5 rounded-lg" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
          {formMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-opacity disabled:opacity-70"
        style={{ minHeight: 44, background: 'var(--acc)', color: '#fff' }}
      >
        {loading
          ? <><SpinnerIcon className="w-4 h-4 animate-spin" />Sending…</>
          : 'Send reset link'}
      </button>

      <button
        type="button"
        onClick={onBack}
        className="flex items-center justify-center gap-1.5 text-sm transition-colors hover:underline"
        style={{ color: 'var(--text-muted)' }}
      >
        <ArrowLeftIcon className="w-3.5 h-3.5" />
        Back to sign in
      </button>
    </form>
  )
}

// ── Decorative left panel (desktop only) ─────────────────────

function LeftPanel() {
  const stars: [number, number][] = [
    [28, 38], [132, 30], [18, 108], [142, 115], [48, 138], [112, 22], [155, 70], [10, 70],
  ]

  return (
    <div
      className="hidden lg:flex lg:w-[45%] xl:w-[42%] flex-col justify-between p-12 relative overflow-hidden shrink-0"
      style={{ background: 'linear-gradient(145deg, #1a1535 0%, #2d245a 55%, #1a1535 100%)' }}
    >
      {/* Ambient glow orbs */}
      <div className="absolute top-16 right-8 w-72 h-72 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(127,119,221,0.25) 0%, transparent 70%)' }} />
      <div className="absolute bottom-28 left-4 w-56 h-56 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(29,158,117,0.18) 0%, transparent 70%)' }} />

      {/* Wordmark */}
      <div className="flex items-center gap-2.5 relative z-10">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'rgba(127,119,221,0.25)', border: '1px solid rgba(127,119,221,0.4)' }}
        >
          <SparkleIcon className="w-4 h-4 text-white" />
        </div>
        <span className="text-lg font-semibold text-white tracking-tight">Familiar</span>
      </div>

      {/* Hero art */}
      <div className="flex-1 flex flex-col items-center justify-center gap-10 relative z-10 py-8">
        <svg width="180" height="180" viewBox="0 0 180 180" fill="none" aria-hidden>
          {/* Outer ring */}
          <circle cx="90" cy="90" r="72" stroke="rgba(157,152,255,0.15)" strokeWidth="1" />
          {/* Mid ring */}
          <circle cx="90" cy="90" r="52" stroke="rgba(157,152,255,0.22)" strokeWidth="1" />
          {/* Moon crescent */}
          <path
            d="M90 38C90 38 124 58 124 90C124 122 90 142 90 142C90 142 108 122 108 90C108 58 90 38 90 38Z"
            fill="rgba(157,152,255,0.35)"
          />
          <path
            d="M90 38C90 38 56 58 56 90C56 122 90 142 90 142"
            stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" fill="none" strokeLinecap="round"
          />
          {/* Stars */}
          {stars.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.5" fill="rgba(255,255,255,0.65)" />
          ))}
          {/* Center dot */}
          <circle cx="90" cy="90" r="3" fill="rgba(157,152,255,0.6)" />
        </svg>

        <div className="text-center max-w-[280px]">
          <h2 className="text-2xl font-semibold text-white leading-snug">
            Your AI-powered<br />Book of Shadows
          </h2>
          <p className="text-sm mt-3 leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>
            A personal spiritual advisor woven into every part of your practice.
          </p>
        </div>

        <div className="flex flex-col gap-3 w-full max-w-[260px]">
          {[
            ['🌔', 'Personalized moon phase guidance'],
            ['🔒', 'Private, encrypted journal'],
            ['✦',  'Full 78-card tarot deck'],
          ].map(([icon, text]) => (
            <div key={text} className="flex items-center gap-3 text-sm" style={{ color: 'rgba(255,255,255,0.65)' }}>
              <span className="w-5 text-center shrink-0" style={{ color: 'rgba(157,152,255,0.85)' }}>{icon}</span>
              {text}
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs relative z-10" style={{ color: 'rgba(255,255,255,0.25)' }}>
        © 2026 Familiar
      </p>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────

type Mode = 'signin' | 'signup' | 'forgot'

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>('signin')
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

  useEffect(() => {
    if (!authLoading && user) router.replace('/home')
  }, [authLoading, user, router])

  const heading = {
    signin: 'Welcome back',
    signup: 'Create your account',
    forgot: 'Reset your password',
  }[mode]

  const subheading = {
    signin: 'Sign in to continue your practice',
    signup: 'Begin your journey with Familiar',
    forgot: null,
  }[mode]

  return (
    <div className="flex min-h-screen">
      <LeftPanel />

      {/* Right / mobile panel */}
      <div className="flex-1 flex flex-col" style={{ background: 'var(--bg)' }}>
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 pt-5 pb-2 lg:px-8 lg:pt-7">
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 text-sm transition-colors hover:underline"
            style={{ color: 'var(--text-muted)' }}
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            Back to home
          </Link>
        </div>

        {/* Centered form area */}
        <div className="flex-1 flex items-center justify-center px-5 py-8">
          <div className="w-full max-w-sm">
            {/* Mobile-only wordmark */}
            <div className="flex items-center gap-2.5 mb-8 lg:hidden">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: 'var(--acc)' }}
              >
                <SparkleIcon className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-base font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
                Familiar
              </span>
            </div>

            {/* Heading */}
            <div className="mb-6">
              <h1 className="text-2xl font-semibold" style={{ color: 'var(--text)' }}>
                {heading}
              </h1>
              {subheading && (
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  {subheading}
                </p>
              )}
            </div>

            {/* Mode tab switcher — not shown on forgot */}
            {mode !== 'forgot' && (
              <div
                className="flex rounded-xl p-1 mb-6"
                role="tablist"
                aria-label="Authentication mode"
                style={{ background: 'var(--bg-input)' }}
              >
                {([['signin', 'Sign in'], ['signup', 'Create account']] as const).map(([m, label]) => (
                  <button
                    key={m}
                    role="tab"
                    aria-selected={mode === m}
                    type="button"
                    onClick={() => setMode(m)}
                    className="flex-1 py-2 rounded-lg text-sm font-medium transition-all"
                    style={
                      mode === m
                        ? {
                            background: 'var(--bg-card)',
                            color: 'var(--text)',
                            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                          }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {/* Active form */}
            {mode === 'signin' && <SignInForm onForgotPassword={() => setMode('forgot')} />}
            {mode === 'signup' && <SignUpForm />}
            {mode === 'forgot' && <ForgotPasswordForm onBack={() => setMode('signin')} />}
          </div>
        </div>
      </div>
    </div>
  )
}
