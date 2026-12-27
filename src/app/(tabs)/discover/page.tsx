'use client'

import { Suspense, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeftIcon, CrystalIcon, HerbIcon, MoonIcon, SparkleIcon } from '@/components/Icons'
import { getMoonPhase, moonPhaseEmoji, type ZodiacSign } from '@/lib/moon'
import { getPlanetaryPositions } from '@/lib/planets'
import {
  ENCYCLOPEDIA_ENTRIES, isRecommendedTonight,
  type EncyclopediaEntry, type EncyclopediaCategory,
} from '@/lib/encyclopedia'

type Section = 'encyclopedia' | 'sky'

function buildEntryPrompt(entry: EncyclopediaEntry, moonSummary: string): string {
  return `I'd like to work with ${entry.name} tonight. Tonight's sky: ${moonSummary}. What guidance do you have for using it well right now?`
}

function buildSkyPrompt(moonSummary: string, alignment: string): string {
  return `Tell me about tonight's sky — ${moonSummary}, with ${alignment}. What guidance or ritual suggestions do you have for tonight?`
}

function buildAltarPrompt(moonSummary: string, alignment: string): string {
  return `Can you help me set up an altar for tonight? Tonight's sky: ${moonSummary}, with ${alignment}. Suggest a layout using what I actually have on hand.`
}

// ── Sub-nav ───────────────────────────────────────────────────

function SectionTabs({ section, onChange }: { section: Section; onChange: (s: Section) => void }) {
  const tabs: { id: Section; label: string; Icon: typeof CrystalIcon }[] = [
    { id: 'encyclopedia', label: 'Encyclopedia', Icon: CrystalIcon },
    { id: 'sky', label: 'Moon & Planets', Icon: MoonIcon },
  ]
  return (
    <div className="flex gap-1.5 px-5 py-3 border-b" style={{ borderColor: 'var(--border)', background: 'var(--bg-card)' }}>
      {tabs.map(tab => {
        const active = section === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors"
            style={{
              background: active ? 'var(--acc)' : 'var(--bg-input)',
              color: active ? '#fff' : 'var(--text-muted)',
            }}
          >
            <tab.Icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}

// ── Encyclopedia ──────────────────────────────────────────────

function EntryCard({ entry, active, recommended, onClick }: {
  entry: EncyclopediaEntry; active: boolean; recommended: boolean; onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start gap-1 text-left px-5 py-4 border-b transition-colors"
      style={{ borderColor: 'var(--border)', background: active ? 'var(--acc-soft)' : 'transparent' }}
    >
      <div className="flex items-center gap-2 w-full">
        <span className="text-sm font-medium truncate flex-1" style={{ color: 'var(--text)' }}>{entry.name}</span>
        {recommended && (
          <span
            className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0"
            style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}
          >
            Tonight
          </span>
        )}
      </div>
      <p className="text-xs truncate w-full" style={{ color: 'var(--text-muted)' }}>{entry.summary}</p>
    </button>
  )
}

function EntryDetail({ entry, recommended, moonSummary, onBack }: {
  entry: EncyclopediaEntry; recommended: boolean; moonSummary: string; onBack: () => void
}) {
  const router = useRouter()
  const Icon = entry.category === 'crystal' ? CrystalIcon : HerbIcon

  return (
    <div className="flex flex-col h-full">
      <div className="md:hidden flex items-center gap-2 px-5 py-4 border-b sticky top-0" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
        <button type="button" onClick={onBack} aria-label="Back" style={{ color: 'var(--text-muted)' }}>
          <ArrowLeftIcon className="w-4 h-4" />
        </button>
        <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{entry.name}</span>
      </div>

      <div className="flex flex-col gap-5 p-5 max-w-xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--acc-soft)', color: 'var(--acc)' }}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>{entry.name}</h2>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {entry.element} · ruled by {entry.planetAffinity}
            </span>
          </div>
          {recommended && (
            <span
              className="ml-auto text-[10px] font-semibold px-2 py-1 rounded-full shrink-0"
              style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}
            >
              Recommended tonight
            </span>
          )}
        </div>

        <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>{entry.description}</p>

        <div className="flex flex-wrap gap-1.5">
          {entry.properties.map(p => (
            <span key={p} className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: 'var(--bg-input)', color: 'var(--text-muted)' }}>
              {p}
            </span>
          ))}
        </div>

        {(entry.zodiacAffinity.length > 0 || entry.moonPhaseAffinity.length > 0) && (
          <div className="flex flex-col gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            {entry.zodiacAffinity.length > 0 && <p>Zodiac affinity: {entry.zodiacAffinity.join(', ')}</p>}
            {entry.moonPhaseAffinity.length > 0 && <p>Best under: {entry.moonPhaseAffinity.join(', ')}</p>}
          </div>
        )}

        <button
          type="button"
          onClick={() => router.push(`/home?prompt=${encodeURIComponent(buildEntryPrompt(entry, moonSummary))}`)}
          className="flex items-center gap-1.5 self-start text-sm font-medium transition-opacity hover:opacity-80"
          style={{ color: 'var(--acc)' }}
        >
          <SparkleIcon className="w-3.5 h-3.5" />
          Ask the advisor ↗
        </button>
      </div>
    </div>
  )
}

function EncyclopediaSection({ moonPhase, zodiacSigns, moonSummary, initialItemId }: {
  moonPhase: ReturnType<typeof getMoonPhase>['phase']; zodiacSigns: ZodiacSign[]; moonSummary: string
  initialItemId?: string | null
}) {
  const initialEntry = useMemo(
    () => (initialItemId ? ENCYCLOPEDIA_ENTRIES.find(e => e.id === initialItemId) ?? null : null),
    [initialItemId]
  )
  const [category, setCategory] = useState<EncyclopediaCategory>(initialEntry?.category ?? 'crystal')
  const [recommendedOnly, setRecommendedOnly] = useState(false)
  const [selected, setSelected] = useState<EncyclopediaEntry | null>(initialEntry)

  const entries = useMemo(() => {
    return ENCYCLOPEDIA_ENTRIES
      .filter(e => e.category === category)
      .filter(e => !recommendedOnly || isRecommendedTonight(e, { moonPhase, zodiacSigns }))
  }, [category, recommendedOnly, moonPhase, zodiacSigns])

  const showList = selected === null ? 'flex' : 'hidden md:flex'
  const showDetail = selected === null ? 'hidden md:flex' : 'flex'

  return (
    <div className="flex flex-1 min-h-0">
      <div className={`${showList} md:flex flex-col w-full md:w-80 lg:w-96 border-r shrink-0 overflow-y-auto`} style={{ borderColor: 'var(--border)' }}>
        <div className="flex flex-col gap-2.5 px-5 py-4 border-b sticky top-0" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
          <div className="flex gap-1.5">
            {(['crystal', 'herb'] as const).map(c => {
              const active = category === c
              const Icon = c === 'crystal' ? CrystalIcon : HerbIcon
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => { setCategory(c); setSelected(null) }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                  style={{ background: active ? 'var(--bg-input)' : 'transparent', color: active ? 'var(--text)' : 'var(--text-muted)' }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {c === 'crystal' ? 'Crystals' : 'Herbs'}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => setRecommendedOnly(v => !v)}
            aria-pressed={recommendedOnly}
            className="flex items-center gap-1.5 self-start px-3 py-1 rounded-full text-xs font-semibold transition-colors"
            style={{
              background: recommendedOnly ? 'var(--teal)' : 'var(--teal-soft)',
              color: recommendedOnly ? '#fff' : 'var(--teal)',
            }}
          >
            🌙 Recommended tonight
          </button>
        </div>

        <div className="flex flex-col">
          {entries.map(entry => (
            <EntryCard
              key={entry.id}
              entry={entry}
              active={selected?.id === entry.id}
              recommended={isRecommendedTonight(entry, { moonPhase, zodiacSigns })}
              onClick={() => setSelected(entry)}
            />
          ))}
          {entries.length === 0 && (
            <p className="text-sm px-5 py-8 text-center" style={{ color: 'var(--text-muted)' }}>
              Nothing matches right now — try turning off &ldquo;Recommended tonight.&rdquo;
            </p>
          )}
        </div>
      </div>

      <div className={`${showDetail} flex-col flex-1 min-w-0 overflow-y-auto`}>
        {selected === null ? (
          <div className="hidden md:flex flex-col items-center justify-center h-full gap-3 px-5 text-center">
            <CrystalIcon className="w-8 h-8" style={{ color: 'var(--text-muted)' } as React.CSSProperties} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Select an item to learn more.</p>
          </div>
        ) : (
          <EntryDetail
            entry={selected}
            recommended={isRecommendedTonight(selected, { moonPhase, zodiacSigns })}
            moonSummary={moonSummary}
            onBack={() => setSelected(null)}
          />
        )}
      </div>
    </div>
  )
}

// ── Moon & planets ────────────────────────────────────────────

function SkySection({ moonSummary, alignment }: { moonSummary: string; alignment: string }) {
  const router = useRouter()
  const today = useMemo(() => new Date(), [])
  const moon = useMemo(() => getMoonPhase(today), [today])
  const planets = useMemo(() => getPlanetaryPositions(today), [today])

  const upcoming = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const date = new Date(today.getTime() + i * 24 * 60 * 60 * 1000)
      return { date, ...getMoonPhase(date) }
    })
  }, [today])

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="flex flex-col gap-6 p-5 max-w-2xl">
        {/* Tonight's moon */}
        <div className="flex items-center gap-4 p-5 rounded-2xl" style={{ background: 'var(--acc-soft)' }}>
          <span className="text-4xl leading-none">{moonPhaseEmoji(moon.phase)}</span>
          <div className="flex flex-col gap-0.5">
            <span className="text-base font-semibold" style={{ color: 'var(--text)' }}>{moon.phase}</span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {moon.zodiacSign} · {moon.illumination}% illuminated · day {moon.ageDays} of the cycle
            </span>
          </div>
        </div>

        {/* Planetary positions */}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Tonight&rsquo;s sky</h3>
          <div className="flex flex-col rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
            {planets.map((p, i) => (
              <div
                key={p.planet}
                className="flex items-center justify-between px-4 py-2.5"
                style={{
                  background: i % 2 === 0 ? 'var(--bg-card)' : 'transparent',
                  borderTop: i === 0 ? 'none' : '1px solid var(--border)',
                }}
              >
                <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>{p.planet}</span>
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{p.zodiacSign}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 14-day moon calendar */}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Next 14 days</h3>
          <div className="grid grid-cols-7 gap-1.5">
            {upcoming.map(({ date, phase }, i) => (
              <div
                key={i}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg"
                style={{ background: i === 0 ? 'var(--acc-soft)' : 'var(--bg-input)' }}
                title={phase}
              >
                <span className="text-lg leading-none">{moonPhaseEmoji(phase)}</span>
                <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  {date.toLocaleDateString(undefined, { day: 'numeric' })}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={() => router.push(`/home?prompt=${encodeURIComponent(buildSkyPrompt(moonSummary, alignment))}`)}
            className="flex items-center gap-1.5 text-sm font-medium transition-opacity hover:opacity-80"
            style={{ color: 'var(--acc)' }}
          >
            <SparkleIcon className="w-3.5 h-3.5" />
            Ask the advisor about tonight&rsquo;s sky ↗
          </button>
          <button
            type="button"
            onClick={() => router.push(`/home?prompt=${encodeURIComponent(buildAltarPrompt(moonSummary, alignment))}`)}
            className="flex items-center gap-1.5 text-sm font-medium transition-opacity hover:opacity-80"
            style={{ color: 'var(--acc)' }}
          >
            <SparkleIcon className="w-3.5 h-3.5" />
            Ask for an altar setup ↗
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────

function DiscoverContent() {
  const searchParams = useSearchParams()
  const initialItemId = searchParams.get('item')
  const [section, setSection] = useState<Section>('encyclopedia')
  const today = useMemo(() => new Date(), [])
  const moon = useMemo(() => getMoonPhase(today), [today])
  const planets = useMemo(() => getPlanetaryPositions(today), [today])
  const sun = planets.find(p => p.planet === 'Sun')
  const zodiacSigns = useMemo(
    () => [moon.zodiacSign, ...(sun ? [sun.zodiacSign] : [])],
    [moon.zodiacSign, sun]
  )
  const moonSummary = `${moon.phase} in ${moon.zodiacSign} (${moon.illumination}% illuminated)`
  const alignment = planets.filter(p => p.planet !== 'Sun').map(p => `${p.planet} in ${p.zodiacSign}`).join(', ')

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--bg)' }}>
      <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)', background: 'var(--bg-card)' }}>
        <h1 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>Discover</h1>
      </div>
      <SectionTabs section={section} onChange={setSection} />
      {section === 'encyclopedia' ? (
        <EncyclopediaSection moonPhase={moon.phase} zodiacSigns={zodiacSigns} moonSummary={moonSummary} initialItemId={initialItemId} />
      ) : (
        <SkySection moonSummary={moonSummary} alignment={alignment} />
      )}
    </div>
  )
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={<div className="flex flex-col h-full" style={{ background: 'var(--bg)' }} />}>
      <DiscoverContent />
    </Suspense>
  )
}
