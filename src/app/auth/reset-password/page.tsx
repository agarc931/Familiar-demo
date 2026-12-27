'use client'

import { Suspense, useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  SparkleIcon, SpinnerIcon, CheckCircleIcon, ArrowLeftIcon,
} from '@/components/Icons'
import { PasswordInput } from '@/components/PasswordInput'
import { createClient } from '@/lib/supabase/client'
import { validatePassword } from '@/lib/auth/password'

type Status = 'verifying' | 'ready' | 'invalid' | 'success'

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-5 py-10" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'var(--acc)' }}
          >
            <SparkleIcon className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-base font-semibold tracking-tight" style={{ color: 'var(--text)' }}>Familiar</span>
        </div>
        {children}
      </div>
    </div>
  )
}

function ResetPasswordForm() {
  const router = useRouter()
  const passId = useId()
  const confirmId = useId()

  const [status, setStatus] = useState<Status>('verifying')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [passwordErr, setPasswordErr] = useState<string | null>(null)
  const [confirmErr, setConfirmErr] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formMsg, setFormMsg] = useState<string | null>(null)

  // The reset email links here with `?code=...` (PKCE). The Supabase
  // browser client's own initialization already detects and exchanges
  // that code for a session as soon as it's created — doing it again here
  // would reuse an already-spent code verifier and fail, which is exactly
  // what was happening. So this just checks whether that automatic
  // exchange left us with a real session; that's what confirms the link
  // was valid, for both the `?code=` flow and any older hash-based one.
  useEffect(() => {
    let cancelled = false
    async function verify() {
      let supabase
      try {
        supabase = createClient()
      } catch {
        if (!cancelled) setStatus('invalid')
        return
      }

      const { data } = await supabase.auth.getSession()
      if (!cancelled) setStatus(data.session ? 'ready' : 'invalid')
    }
    verify()
    return () => { cancelled = true }
  }, [])

  function validate() {
    const pErr = validatePassword(password)
    const cErr = !confirm ? 'Please confirm your password' : confirm !== password ? 'Passwords do not match' : null
    setPasswordErr(pErr)
    setConfirmErr(cErr)
    return !pErr && !cErr
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormMsg(null)
    if (!validate()) return
    setSubmitting(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setFormMsg(error.message)
        setSubmitting(false)
        return
      }
      setStatus('success')
    } catch (err) {
      setFormMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  if (status === 'verifying') {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-3 py-6">
          <SpinnerIcon className="w-5 h-5 animate-spin" style={{ color: 'var(--acc)' }} />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Verifying your reset link…</p>
        </div>
      </Shell>
    )
  }

  if (status === 'invalid') {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-4 text-center">
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text)' }}>Link expired or invalid</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            This password reset link has expired or was already used. Request a new one from the sign-in page.
          </p>
          <Link
            href="/auth"
            className="flex items-center gap-1.5 text-sm transition-colors hover:underline"
            style={{ color: 'var(--acc)' }}
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            Back to sign in
          </Link>
        </div>
      </Shell>
    )
  }

  if (status === 'success') {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-5 text-center">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center"
            style={{ background: 'var(--teal-soft)' }}
          >
            <CheckCircleIcon className="w-7 h-7" style={{ color: 'var(--teal)' }} />
          </div>
          <div>
            <p className="font-semibold" style={{ color: 'var(--text)' }}>Password updated</p>
            <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              You&apos;re signed in with your new password.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/home')}
            className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-opacity disabled:opacity-70"
            style={{ minHeight: 44, background: 'var(--acc)', color: '#fff' }}
          >
            Continue to Familiar
          </button>
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold" style={{ color: 'var(--text)' }}>Set a new password</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Choose a new password for your account.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <PasswordInput
          id={passId}
          label="New password"
          value={password}
          onChange={v => { setPassword(v); setPasswordErr(null) }}
          error={passwordErr}
          autoComplete="new-password"
        />
        <PasswordInput
          id={confirmId}
          label="Confirm new password"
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
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-opacity disabled:opacity-70"
          style={{ minHeight: 44, background: 'var(--acc)', color: '#fff' }}
        >
          {submitting
            ? <><SpinnerIcon className="w-4 h-4 animate-spin" />Updating…</>
            : 'Update password'}
        </button>
      </form>
    </Shell>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Shell><div /></Shell>}>
      <ResetPasswordForm />
    </Suspense>
  )
}
