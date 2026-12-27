'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SparkleIcon, CardsIcon, BookIcon, FeatherIcon, SunIcon, UserIcon, ShieldIcon } from './Icons'
import { useTheme } from './ThemeProvider'
import { useAuth } from './AuthProvider'
import { useProfile } from '@/hooks/useProfile'
import { getMoonPhase, moonPhaseEmoji } from '@/lib/moon'

const TABS = [
  { href: '/home',       label: 'Home',       Icon: SparkleIcon },
  { href: '/divination', label: 'Divination', Icon: CardsIcon   },
  { href: '/discover',   label: 'Discover',   Icon: BookIcon    },
  { href: '/journal',    label: 'Journal',    Icon: FeatherIcon },
]

export function Sidebar() {
  const pathname = usePathname()
  const { isDark, toggle } = useTheme()
  const { user, loading: authLoading } = useAuth()
  const { profile } = useProfile()
  const moon = useMemo(() => getMoonPhase(), [])

  return (
    <aside
      className="w-56 flex flex-col h-full border-r shrink-0"
      style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
    >
      {/* Wordmark */}
      <div className="px-5 pt-6 pb-4 flex items-center gap-2.5">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: 'var(--acc)' }}
        >
          <SparkleIcon className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="text-base font-semibold tracking-tight flex-1" style={{ color: 'var(--text)' }}>
          Familiar
        </span>
      </div>

      {/* Moon phase chip */}
      <div
        className="mx-3 mb-3 px-3 py-2 rounded-lg text-sm"
        style={{ background: 'var(--teal-soft)' }}
      >
        <div className="font-medium text-xs" style={{ color: 'var(--teal)' }}>
          {moonPhaseEmoji(moon.phase)} {moon.phase} · {moon.zodiacSign}
        </div>
        <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {moon.illumination}% illuminated
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-0.5 overflow-y-auto">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
              style={{
                background: active ? 'var(--acc-soft)' : 'transparent',
                color:      active ? 'var(--acc)'      : 'var(--text-muted)',
              }}
            >
              <Icon />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Account / admin, then dark mode toggle */}
      <div className="p-2 pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
        {user && (
          <Link
            href="/profile"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            style={{
              background: pathname === '/profile' ? 'var(--acc-soft)' : 'transparent',
              color:      pathname === '/profile' ? 'var(--acc)'      : 'var(--text-muted)',
            }}
          >
            <UserIcon />
            Account
          </Link>
        )}
        {!authLoading && !user && (
          <Link
            href="/auth"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            <UserIcon />
            Sign in
          </Link>
        )}
        {profile?.is_admin && (
          <Link
            href="/admin/usage"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
            style={{
              background: pathname === '/admin/usage' ? 'var(--acc-soft)' : 'transparent',
              color:      pathname === '/admin/usage' ? 'var(--acc)'      : 'var(--text-muted)',
            }}
          >
            <ShieldIcon />
            AI usage
          </Link>
        )}
        <button
          onClick={toggle}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors"
          style={{ color: 'var(--text-muted)' }}
        >
          <SunIcon />
          {isDark ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </aside>
  )
}
