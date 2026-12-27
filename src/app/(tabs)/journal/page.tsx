'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, CardsIcon, SparkleIcon, SpinnerIcon, PlusIcon, FeatherIcon } from '@/components/Icons'
import { useSupplies } from '@/hooks/useSupplies'
import { SUPPLY_CATEGORIES } from '@/lib/supplyCategories'
import { describeMoonPhase } from '@/lib/moon'
import {
  SPREADS, CARD_OPTION_GROUPS, getCardByName,
  type Orientation, type SpreadType,
} from '@/lib/tarot/deck'
import { saveReading } from '@/lib/tarot/storage'
import {
  listEntries, saveEntry, deleteEntry,
  type JournalEntry, type Mood,
} from '@/lib/journal/storage'

const MOODS: { id: Mood; label: string; color: string }[] = [
  { id: 'grounded',   label: 'Grounded',   color: '#4F7942' },
  { id: 'grateful',   label: 'Grateful',   color: 'var(--amber)' },
  { id: 'curious',    label: 'Curious',    color: 'var(--acc)' },
  { id: 'energized',  label: 'Energized',  color: '#E0703A' },
  { id: 'anxious',    label: 'Anxious',    color: '#E5534B' },
  { id: 'melancholy', label: 'Melancholy', color: '#5B6B8C' },
]

function moodFor(id: Mood | null) {
  return MOODS.find(m => m.id === id) ?? null
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n).trimEnd()}…` : s
}

function buildAdvisorPrompt(entry: JournalEntry): string {
  const mood = moodFor(entry.mood)
  const parts = [`I'd like to talk through a journal entry from ${formatDate(entry.createdAt)}.`]
  if (mood) parts.push(`I was feeling ${mood.label.toLowerCase()}.`)
  if (entry.title) parts.push(`Title: "${entry.title}."`)
  if (entry.body) parts.push(`Here's what I wrote: "${truncate(entry.body, 400)}"`)
  parts.push('What guidance do you have?')
  return parts.join(' ')
}

// ── Mood selector ────────────────────────────────────────────

function MoodPicker({ value, onChange }: { value: Mood | null; onChange: (m: Mood | null) => void }) {
  return (
    <div className="grid grid-cols-6 gap-1.5">
      {MOODS.map(m => {
        const active = value === m.id
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(active ? null : m.id)}
            aria-pressed={active}
            className="flex flex-col items-center gap-1.5 py-2 rounded-lg transition-all"
            style={{ background: active ? 'var(--bg-input)' : 'transparent' }}
          >
            <span
              className="w-6 h-6 rounded-full shrink-0"
              style={{
                background: m.color,
                boxShadow: active ? `0 0 0 2px var(--bg-card), 0 0 0 4px ${m.color}` : 'none',
              }}
            />
            <span className="text-[10px] font-medium leading-none text-center" style={{ color: 'var(--text-muted)' }}>
              {m.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ── New / edit entry form ────────────────────────────────────

interface EntryFormProps {
  initial: JournalEntry | null
  /** Seeds the reading-note field on a brand-new entry — e.g. handed off from LogReadingForm after logging a physical reading. Ignored when editing an existing entry. */
  prefillReadingNote?: string
  onCancel: () => void
  onSaved: (entry: JournalEntry) => void
}

function EntryForm({ initial, prefillReadingNote, onCancel, onSaved }: EntryFormProps) {
  const { supplies, loading: suppliesLoading } = useSupplies()
  const titleId = useId()
  const bodyId = useId()
  const readingId = useId()

  const [title, setTitle] = useState(initial?.title ?? '')
  const [body, setBody] = useState(initial?.body ?? '')
  const [mood, setMood] = useState<Mood | null>(initial?.mood ?? null)
  const [taggedSupplies, setTaggedSupplies] = useState<string[]>(initial?.supplies ?? [])
  const [readingNote, setReadingNote] = useState(initial?.readingNote ?? prefillReadingNote ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function toggleSupply(name: string) {
    setTaggedSupplies(prev =>
      prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const entry = await saveEntry({
        id: initial?.id,
        title: title.trim(),
        body: body.trim(),
        mood,
        moonPhase: initial?.moonPhase ?? describeMoonPhase(),
        supplies: taggedSupplies,
        readingNote: readingNote.trim(),
      })
      onSaved(entry)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this entry. Please try again.')
      setSaving(false)
    }
  }

  const fieldStyle: React.CSSProperties = {
    minHeight: 44,
    background: 'var(--bg-input)',
    color: 'var(--text)',
    borderColor: 'var(--border)',
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={titleId} className="text-sm font-medium" style={{ color: 'var(--text)' }}>Title</label>
        <input
          id={titleId}
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="What's this entry about?"
          className="w-full rounded-xl px-4 py-3 text-sm outline-none border"
          style={fieldStyle}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>Mood</span>
        <MoodPicker value={mood} onChange={setMood} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={bodyId} className="text-sm font-medium" style={{ color: 'var(--text)' }}>Reflection</label>
        <textarea
          id={bodyId}
          value={body}
          onChange={e => setBody(e.target.value)}
          rows={8}
          placeholder="Write freely — saved on this device, encrypted."
          className="w-full rounded-xl px-4 py-3 text-sm outline-none border resize-none leading-relaxed"
          style={fieldStyle}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>Supplies used</span>
        {suppliesLoading ? (
          <SpinnerIcon className="w-4 h-4 animate-spin" style={{ color: 'var(--text-muted)' }} />
        ) : supplies.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            You haven&apos;t saved any supplies yet —{' '}
            <Link href="/profile/supplies" className="underline" style={{ color: 'var(--acc)' }}>add some to your profile</Link>.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {SUPPLY_CATEGORIES.map(({ id, label }) => {
              const items = supplies.filter(s => s.category === id)
              if (items.length === 0) return null
              return (
                <div key={id} className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium uppercase tracking-wide mr-0.5" style={{ color: 'var(--text-muted)' }}>
                    {label}
                  </span>
                  {items.map(item => {
                    const active = taggedSupplies.includes(item.name)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleSupply(item.name)}
                        aria-pressed={active}
                        className="px-2.5 py-1 rounded-full text-xs font-medium border transition-colors"
                        style={
                          active
                            ? { background: 'var(--acc-soft)', color: 'var(--acc)', borderColor: 'var(--acc)' }
                            : { background: 'var(--bg-card)', color: 'var(--text)', borderColor: 'var(--border)' }
                        }
                      >
                        {item.name}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={readingId} className="text-sm font-medium" style={{ color: 'var(--text)' }}>
          Tarot reading or ritual note <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
        </label>
        <input
          id={readingId}
          type="text"
          value={readingNote}
          onChange={e => setReadingNote(e.target.value)}
          placeholder="e.g. Three of Cups, upright — new friendships"
          className="w-full rounded-xl px-4 py-3 text-sm outline-none border"
          style={fieldStyle}
        />
      </div>

      {error && (
        <p role="alert" className="text-xs px-3 py-2.5 rounded-lg" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-opacity disabled:opacity-70"
          style={{ minHeight: 44, background: 'var(--acc)', color: '#fff' }}
        >
          {saving ? <><SpinnerIcon className="w-4 h-4 animate-spin" />Saving…</> : 'Save entry'}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="rounded-xl px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
          style={{ minHeight: 44, color: 'var(--text-muted)' }}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

// ── Entry detail ─────────────────────────────────────────────

function EntryDetail({
  entry, onBack, onEdit, onDelete,
}: {
  entry: JournalEntry
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const router = useRouter()
  const mood = moodFor(entry.mood)

  return (
    <div className="p-5">
      <button
        type="button"
        onClick={onBack}
        className="md:hidden inline-flex items-center gap-1.5 text-sm mb-4 transition-colors"
        style={{ color: 'var(--text-muted)' }}
      >
        <ArrowLeftIcon className="w-3.5 h-3.5" />
        All entries
      </button>

      <div className="flex items-center gap-2 mb-1 flex-wrap">
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatDate(entry.createdAt)}</p>
        <span style={{ color: 'var(--text-muted)' }}>·</span>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{entry.moonPhase}</p>
      </div>

      <h2 className="text-xl font-semibold mb-3" style={{ color: 'var(--text)' }}>
        {entry.title || 'Untitled entry'}
      </h2>

      {mood && (
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mb-4"
          style={{ background: 'var(--bg-input)' }}
        >
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: mood.color }} />
          <span style={{ color: 'var(--text)' }}>{mood.label}</span>
        </div>
      )}

      {entry.body && (
        <p className="text-sm leading-relaxed whitespace-pre-wrap mb-5" style={{ color: 'var(--text)' }}>
          {entry.body}
        </p>
      )}

      {entry.supplies.length > 0 && (
        <div className="mb-5">
          <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>Supplies used</p>
          <div className="flex flex-wrap gap-1.5">
            {entry.supplies.map(name => (
              <span
                key={name}
                className="px-2.5 py-1 rounded-full text-xs font-medium border"
                style={{ color: 'var(--text)', borderColor: 'var(--border)' }}
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      )}

      {entry.readingNote && (
        <div className="mb-6">
          <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Reading / ritual note</p>
          <p className="text-sm" style={{ color: 'var(--text)' }}>{entry.readingNote}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
        <button
          type="button"
          onClick={() => router.push(`/home?prompt=${encodeURIComponent(buildAdvisorPrompt(entry))}`)}
          className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-opacity hover:opacity-85"
          style={{ background: 'var(--acc-soft)', color: 'var(--acc)' }}
        >
          <SparkleIcon className="w-3.5 h-3.5" />
          Ask the advisor about this entry ↗
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-xl px-3.5 py-2 text-sm font-medium border transition-colors"
          style={{ color: 'var(--text)', borderColor: 'var(--border)' }}
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded-xl px-3.5 py-2 text-sm font-medium transition-colors"
          style={{ color: '#E5534B' }}
        >
          Delete
        </button>
      </div>
    </div>
  )
}

// ── Log a physical reading ───────────────────────────────────
// Physical readings come first in this app, and the prompt to log one lives here (Journal) and in the advisor's own
// language — not as a control on the Divination tab, which is for digital
// draws. Saves straight into the same local, encrypted tarot-reading store
// as a digital draw (src/lib/tarot/storage.ts), tagged source: 'physical',
// so it shows up in Divination's history too.

function LogReadingForm({
  onCancel, onLogged,
}: {
  onCancel: () => void
  onLogged: (summary: string) => void
}) {
  const [spreadType, setSpreadType] = useState<SpreadType | null>(null)
  const [cards, setCards] = useState<{ cardName: string; orientation: Orientation }[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function pickSpread(type: SpreadType) {
    setSpreadType(type)
    setCards(SPREADS[type].positions.map(() => ({ cardName: '', orientation: 'upright' as Orientation })))
    setError(null)
  }

  function updateCard(i: number, patch: Partial<{ cardName: string; orientation: Orientation }>) {
    setCards(prev => prev.map((c, idx) => (idx === i ? { ...c, ...patch } : c)))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!spreadType) return
    if (cards.some(c => !c.cardName)) {
      setError('Choose a card for every position.')
      return
    }

    const positions = SPREADS[spreadType].positions
    const resolved = cards.map(c => getCardByName(c.cardName))
    if (resolved.some(card => !card)) {
      setError('One of those card names could not be matched to the deck.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      await saveReading({
        spreadType,
        cards: resolved.map((card, i) => ({ position: positions[i], cardId: card!.id, orientation: cards[i].orientation })),
        moonPhase: describeMoonPhase(),
        source: 'physical',
      })
      const summary = resolved
        .map((card, i) => `${positions[i]} — ${card!.name}${cards[i].orientation === 'reversed' ? ' (reversed)' : ''}`)
        .join('; ')
      onLogged(summary)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this reading.')
      setSaving(false)
    }
  }

  const fieldStyle: React.CSSProperties = {
    minHeight: 44,
    background: 'var(--bg-input)',
    color: 'var(--text)',
    borderColor: 'var(--border)',
  }

  return (
    <div className="flex flex-col gap-5 p-5">
      <div>
        <h2 className="text-lg font-semibold mb-1" style={{ color: 'var(--text)' }}>Log a physical reading</h2>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Drew your own cards offline? Record them here — saved privately, encrypted, on this device, alongside your digital readings.
        </p>
      </div>

      {!spreadType ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-sm">
          {(Object.keys(SPREADS) as SpreadType[]).map(type => (
            <button
              key={type}
              type="button"
              onClick={() => pickSpread(type)}
              className="flex flex-col items-center gap-2 rounded-2xl px-4 py-6 border transition-opacity hover:opacity-85"
              style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
            >
              <CardsIcon className="w-6 h-6" style={{ color: 'var(--acc)' } as React.CSSProperties} />
              <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{SPREADS[type].label}</span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {SPREADS[type].positions.length} card{SPREADS[type].positions.length > 1 ? 's' : ''}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {SPREADS[spreadType].positions.map((position, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <label className="text-sm font-medium" style={{ color: 'var(--text)' }}>{i + 1}. {position}</label>
              <div className="flex gap-2">
                <select
                  value={cards[i]?.cardName ?? ''}
                  onChange={e => updateCard(i, { cardName: e.target.value })}
                  className="flex-1 rounded-xl px-3 py-2.5 text-sm outline-none border"
                  style={fieldStyle}
                >
                  <option value="">Select a card…</option>
                  {CARD_OPTION_GROUPS.map(group => (
                    <optgroup key={group.label} label={group.label}>
                      {group.names.map(name => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <div className="inline-flex rounded-xl border p-1 shrink-0" style={{ borderColor: 'var(--border)' }}>
                  {(['upright', 'reversed'] as Orientation[]).map(o => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => updateCard(i, { orientation: o })}
                      aria-pressed={cards[i]?.orientation === o}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors"
                      style={
                        cards[i]?.orientation === o
                          ? { background: 'var(--acc)', color: '#fff' }
                          : { background: 'transparent', color: 'var(--text-muted)' }
                      }
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {error && (
            <p role="alert" className="text-xs px-3 py-2.5 rounded-lg" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
              {error}
            </p>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-opacity disabled:opacity-70"
              style={{ minHeight: 44, background: 'var(--acc)', color: '#fff' }}
            >
              {saving ? <><SpinnerIcon className="w-4 h-4 animate-spin" />Saving…</> : 'Save reading'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setSpreadType(null)}
              className="rounded-xl px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
              style={{ minHeight: 44, color: 'var(--text-muted)' }}
            >
              Back
            </button>
          </div>
        </form>
      )}

      <button
        type="button"
        onClick={onCancel}
        className="self-start text-xs underline"
        style={{ color: 'var(--text-muted)' }}
      >
        Cancel
      </button>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────

type View =
  | { kind: 'empty' }
  | { kind: 'new'; prefillReadingNote?: string }
  | { kind: 'edit'; entry: JournalEntry }
  | { kind: 'detail'; entry: JournalEntry }
  | { kind: 'log-reading' }

export default function JournalPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [view, setView] = useState<View>({ kind: 'empty' })

  useEffect(() => {
    listEntries()
      .then(setEntries)
      .catch(err => setLoadError(err instanceof Error ? err.message : 'Could not load your journal.'))
      .finally(() => setLoading(false))
  }, [])

  function handleSaved(entry: JournalEntry) {
    setEntries(prev => {
      const exists = prev.some(e => e.id === entry.id)
      const next = exists ? prev.map(e => (e.id === entry.id ? entry : e)) : [entry, ...prev]
      return [...next].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    })
    setView({ kind: 'detail', entry })
  }

  function handleLogged(summary: string) {
    setView({ kind: 'new', prefillReadingNote: summary })
  }

  async function handleDelete(entry: JournalEntry) {
    if (!window.confirm('Delete this journal entry? This cannot be undone.')) return
    try {
      await deleteEntry(entry.id)
      setEntries(prev => prev.filter(e => e.id !== entry.id))
      setView({ kind: 'empty' })
    } catch {
      // Entry stays in the list if deletion failed — nothing further to do here.
    }
  }

  const showList = view.kind === 'empty' ? 'flex' : 'hidden md:flex'
  const showDetail = view.kind === 'empty' ? 'hidden md:flex' : 'flex'

  return (
    <div className="flex h-full" style={{ background: 'var(--bg)' }}>
      {/* Entry list */}
      <div
        className={`${showList} md:flex flex-col w-full md:w-80 lg:w-96 border-r shrink-0 overflow-y-auto`}
        style={{ borderColor: 'var(--border)' }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b sticky top-0"
          style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <h1 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>Journal</h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView({ kind: 'log-reading' })}
              aria-label="Log a physical reading"
              title="Log a physical reading"
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-opacity hover:opacity-80 border"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <CardsIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setView({ kind: 'new' })}
              aria-label="New entry"
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-opacity hover:opacity-80"
              style={{ background: 'var(--acc)', color: '#fff' }}
            >
              <PlusIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <SpinnerIcon className="w-5 h-5 animate-spin" style={{ color: 'var(--acc)' }} />
          </div>
        ) : loadError ? (
          <p className="text-sm px-5 py-6" style={{ color: 'var(--text-muted)' }}>{loadError}</p>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 px-5 text-center">
            <FeatherIcon className="w-8 h-8" style={{ color: 'var(--text-muted)' } as React.CSSProperties} />
            <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>No entries yet</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Encrypted and saved only on this device. If you ask the advisor about an entry, or mention tarot, cards, or readings, short excerpts are sent to our AI provider to answer you.
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            {entries.map(entry => {
              const mood = moodFor(entry.mood)
              const active = (view.kind === 'detail' || view.kind === 'edit') && view.entry.id === entry.id
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setView({ kind: 'detail', entry })}
                  className="flex flex-col items-start gap-1 text-left px-5 py-4 border-b transition-colors"
                  style={{ borderColor: 'var(--border)', background: active ? 'var(--acc-soft)' : 'transparent' }}
                >
                  <div className="flex items-center gap-2 w-full">
                    {mood && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: mood.color }} />}
                    <span className="text-sm font-medium truncate flex-1" style={{ color: 'var(--text)' }}>
                      {entry.title || 'Untitled entry'}
                    </span>
                  </div>
                  <p className="text-xs truncate w-full" style={{ color: 'var(--text-muted)' }}>
                    {formatDate(entry.createdAt)}{entry.body ? ` · ${truncate(entry.body, 60)}` : ''}
                  </p>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Detail / form pane */}
      <div className={`${showDetail} flex-col flex-1 min-w-0 overflow-y-auto`}>
        {view.kind === 'empty' && (
          <div className="hidden md:flex flex-col items-center justify-center h-full gap-3 px-5 text-center">
            <FeatherIcon className="w-8 h-8" style={{ color: 'var(--text-muted)' } as React.CSSProperties} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Select an entry, or start a new one.
            </p>
          </div>
        )}
        {view.kind === 'new' && (
          <EntryForm
            initial={null}
            prefillReadingNote={view.prefillReadingNote}
            onCancel={() => setView({ kind: 'empty' })}
            onSaved={handleSaved}
          />
        )}
        {view.kind === 'edit' && (
          <EntryForm
            initial={view.entry}
            onCancel={() => setView({ kind: 'detail', entry: view.entry })}
            onSaved={handleSaved}
          />
        )}
        {view.kind === 'detail' && (
          <EntryDetail
            entry={view.entry}
            onBack={() => setView({ kind: 'empty' })}
            onEdit={() => setView({ kind: 'edit', entry: view.entry })}
            onDelete={() => handleDelete(view.entry)}
          />
        )}
        {view.kind === 'log-reading' && (
          <LogReadingForm
            onCancel={() => setView({ kind: 'empty' })}
            onLogged={handleLogged}
          />
        )}
      </div>
    </div>
  )
}
