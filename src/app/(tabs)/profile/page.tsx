'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { SpinnerIcon } from '@/components/Icons'
import { useAuth } from '@/components/AuthProvider'
import { createClient } from '@/lib/supabase/client'

export default function AccountPage() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !user) router.replace('/auth')
  }, [loading, user, router])

  async function signOut() {
    setSigningOut(true)
    setError(null)
    const { error } = await createClient().auth.signOut()
    if (error) {
      console.error('Could not sign out:', error)
      setError('We couldn’t sign you out. Check your connection and try again.')
      setSigningOut(false)
      return
    }
    router.replace('/auth')
  }

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center h-full" style={{ background: 'var(--bg)' }}>
        <SpinnerIcon className="w-6 h-6 animate-spin" style={{ color: 'var(--acc)' }} />
      </div>
    )
  }

  const row = 'w-full flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-medium border'
  const rowStyle = { minHeight: 44, color: 'var(--text)', borderColor: 'var(--border)' }

  return (
    <div className="h-full overflow-y-auto px-5 py-8" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-md mx-auto flex flex-col gap-3">
        <h1 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>Account</h1>
        <p className="text-sm mb-2" style={{ color: 'var(--text-muted)' }}>{user.email}</p>
        <Link href="/profile/supplies" className={row} style={rowStyle}>My Supplies</Link>
        <Link href="/privacy" className={row} style={rowStyle}>How your data is used</Link>
        <button type="button" onClick={signOut} disabled={signingOut} className={`${row} disabled:opacity-70`} style={rowStyle}>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
        {error && (
          <p role="alert" className="text-xs px-3 py-2.5 rounded-lg" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
            {error}
          </p>
        )}
        <p className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>
          Signing out doesn&apos;t delete the journal and readings saved on this device.
        </p>
      </div>
    </div>
  )
}
