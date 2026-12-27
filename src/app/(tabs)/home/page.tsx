'use client'

import { Suspense, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { AdvisorChat } from '@/components/AdvisorChat'
import { SparkleIcon, SunIcon } from '@/components/Icons'
import { useTheme } from '@/components/ThemeProvider'
import { getMoonPhase, moonPhaseEmoji } from '@/lib/moon'

function MobileHeader() {
  const { toggle } = useTheme()
  const moon = useMemo(() => getMoonPhase(), [])
  return (
    <header
      className="md:hidden flex items-center px-4 py-3 border-b gap-3"
      style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
    >
      {/* Wordmark */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center"
          style={{ background: 'var(--acc)' }}
        >
          <SparkleIcon className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="text-sm font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
          Familiar
        </span>
      </div>

      {/* Moon chip */}
      <div
        className="flex-1 mx-2 px-3 py-1.5 rounded-full text-xs font-medium"
        style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}
      >
        {moonPhaseEmoji(moon.phase)} {moon.phase} · {moon.zodiacSign}
      </div>

      {/* Dark mode toggle */}
      <button
        onClick={toggle}
        className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
        style={{ color: 'var(--text-muted)' }}
        aria-label="Toggle dark mode"
      >
        <SunIcon className="w-5 h-5" />
      </button>
    </header>
  )
}

function HomeContent() {
  const searchParams = useSearchParams()
  const prompt = searchParams.get('prompt')

  return (
    <div className="flex flex-col h-full">
      <MobileHeader />
      <div className="flex-1 overflow-hidden">
        <AdvisorChat initialPrompt={prompt ?? undefined} />
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="flex flex-col h-full" />}>
      <HomeContent />
    </Suspense>
  )
}
