'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SparkleIcon, CardsIcon, BookIcon, FeatherIcon, UserIcon, ShieldIcon } from './Icons'
import { useAuth } from './AuthProvider'
import { useProfile } from '@/hooks/useProfile'

const TABS = [
  { href: '/home',       label: 'Home',     Icon: SparkleIcon },
  { href: '/divination', label: 'Cards',    Icon: CardsIcon   },
  { href: '/discover',   label: 'Discover', Icon: BookIcon    },
  { href: '/journal',    label: 'Journal',  Icon: FeatherIcon },
]

export function TabBar() {
  const pathname = usePathname()
  const { user, loading: authLoading } = useAuth()
  const { profile } = useProfile()

  return (
    <nav
      className="flex items-stretch border-t"
      style={{
        background: 'var(--bg-card)',
        borderColor: 'var(--border)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {TABS.map(({ href, label, Icon }) => {
        const active = pathname === href
        return (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center justify-center flex-1 py-2 gap-1 transition-colors"
            style={{ color: active ? 'var(--acc)' : 'var(--text-muted)' }}
          >
            <Icon />
            <span className="text-[10px] font-medium leading-none">{label}</span>
          </Link>
        )
      })}
      {user && (
        <Link
          href="/profile"
          className="flex flex-col items-center justify-center flex-1 py-2 gap-1 transition-colors"
          style={{ color: pathname === '/profile' ? 'var(--acc)' : 'var(--text-muted)' }}
        >
          <UserIcon />
          <span className="text-[10px] font-medium leading-none">Account</span>
        </Link>
      )}
      {!authLoading && !user && (
        <Link
          href="/auth"
          className="flex flex-col items-center justify-center flex-1 py-2 gap-1 transition-colors"
          style={{ color: 'var(--text-muted)' }}
        >
          <UserIcon />
          <span className="text-[10px] font-medium leading-none">Sign in</span>
        </Link>
      )}
      {profile?.is_admin && (
        <Link
          href="/admin/usage"
          className="flex flex-col items-center justify-center flex-1 py-2 gap-1 transition-colors"
          style={{ color: pathname === '/admin/usage' ? 'var(--acc)' : 'var(--text-muted)' }}
        >
          <ShieldIcon />
          <span className="text-[10px] font-medium leading-none">AI usage</span>
        </Link>
      )}
    </nav>
  )
}
