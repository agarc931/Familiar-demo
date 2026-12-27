'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  SparkleIcon, SpinnerIcon, PlusIcon, XIcon, CheckCircleIcon,
} from '@/components/Icons'
import { useAuth } from '@/components/AuthProvider'
import { useProfile } from '@/hooks/useProfile'
import { useAgeConfirmation } from '@/hooks/useAgeConfirmation'
import { createClient } from '@/lib/supabase/client'
import { SUPPLY_CATEGORIES, SUGGESTED_SUPPLIES } from '@/lib/supplyCategories'
import type { SupplyCategory } from '@/lib/supabase/types'

type SelectedItem = { name: string; category: SupplyCategory }

function keyFor(category: SupplyCategory, name: string) {
  return `${category}|${name.toLowerCase()}`
}

// Shown to every sign-up method (email and OAuth alike both land here via
// OnboardingGuard) before anything else, and — since onboarding_completed
// doesn't gate it — also retroactively to any account that finished
// onboarding before this step existed (see the `step` logic below). The
// journal/tarot-history wording mirrors exactly what AdvisorChat.tsx's
// buildTarotContext() actually does, not a generic privacy blurb.
function WelcomeGate({ onContinue, submitting, error }: {
  onContinue: () => void
  submitting: boolean
  error: string | null
}) {
  const checkboxId = useId()
  const [ageConfirmed, setAgeConfirmed] = useState(false)

  return (
    <div className="w-full max-w-lg">
      <div className="flex items-center justify-center gap-2.5 mb-8">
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

      <div className="text-center mb-6">
        <h1 className="text-2xl font-semibold" style={{ color: 'var(--text)' }}>
          Before you begin
        </h1>
      </div>

      <div className="flex flex-col gap-3 mb-6">
        <div className="rounded-xl border p-4 text-sm leading-relaxed" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text)' }}>
          <p className="font-medium mb-1">Your Book of Shadows is an AI</p>
          <p style={{ color: 'var(--text-muted)' }}>
            The advisor you&apos;ll talk to is an AI system, not a human or a licensed professional. Its guidance is
            for reflection and practice, not medical, legal, or financial advice.
          </p>
        </div>

        <div className="rounded-xl border p-4 text-sm leading-relaxed" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text)' }}>
          <p className="font-medium mb-1">Your journal is saved on this device</p>
          <p style={{ color: 'var(--text-muted)' }}>
            Your journal and saved tarot readings are stored only in this browser on this device. They don&apos;t
            sync, and they can&apos;t be recovered if you clear your browser data or lose the device. If you ask the
            advisor about an entry, or your message mentions tarot, cards, or readings, short excerpts from recent
            entries and readings are sent to the AI provider to answer you.
          </p>
        </div>
      </div>

      <label htmlFor={checkboxId} className="flex items-start gap-3 mb-6 cursor-pointer select-none">
        <input
          id={checkboxId}
          type="checkbox"
          checked={ageConfirmed}
          onChange={e => setAgeConfirmed(e.target.checked)}
          className="mt-0.5 rounded shrink-0"
          style={{ width: 18, height: 18, accentColor: 'var(--acc)' }}
        />
        <span className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
          I confirm that I am 18 years of age or older. See{' '}
          <Link href="/privacy" target="_blank" className="underline hover:opacity-80" style={{ color: 'var(--acc)' }}>how your data is used</Link>.
        </span>
      </label>

      {error && (
        <p role="alert" className="text-xs px-3 py-2.5 rounded-lg mb-4" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={!ageConfirmed || submitting}
        onClick={onContinue}
        className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-opacity disabled:opacity-50"
        style={{ minHeight: 44, background: 'var(--acc)', color: '#fff' }}
      >
        {submitting
          ? <><SpinnerIcon className="w-4 h-4 animate-spin" />Continuing…</>
          : 'Continue'}
      </button>
    </div>
  )
}

export default function OnboardingPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const { profile, loading: profileLoading, updateProfile } = useProfile()
  const { confirmed: ageConfirmed, loading: ageLoading, confirm: confirmAge } = useAgeConfirmation()

  // Brand-new sign-ups see the gate, then the supply picker, in order.
  // Existing accounts that already finished onboarding before this gate
  // existed land straight on 'gate' too (see the redirect effect below,
  // which no longer treats onboarding_completed alone as "done") — but
  // skip straight to /home after confirming, since they don't need the
  // supply picker again.
  const [step, setStep] = useState<'gate' | 'supplies'>('gate')
  const [gateSubmitting, setGateSubmitting] = useState(false)
  const [gateError, setGateError] = useState<string | null>(null)

  const [activeCategory, setActiveCategory] = useState<SupplyCategory>('crystal')
  const [customItems, setCustomItems] = useState<Record<SupplyCategory, string[]>>({
    crystal: [], herb: [], tarot_deck: [], tool: [], other: [],
  })
  const [selected, setSelected] = useState<Map<string, SelectedItem>>(new Map())
  const [customValue, setCustomValue] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const customInputId = useId()

  useEffect(() => {
    if (!authLoading && !user) router.replace('/auth')
  }, [authLoading, user, router])

  // onboarding_completed alone no longer means "nothing left to do" —
  // an account can have finished onboarding before the age gate existed.
  // Only skip straight to /home once both are satisfied.
  useEffect(() => {
    if (!profileLoading && !ageLoading && profile?.onboarding_completed && ageConfirmed) {
      router.replace('/home')
    }
  }, [profileLoading, ageLoading, profile, ageConfirmed, router])

  async function handleGateContinue() {
    setGateSubmitting(true)
    setGateError(null)
    try {
      await confirmAge()
      if (profile?.onboarding_completed) {
        router.push('/home')
        return
      }
      setStep('supplies')
      setGateSubmitting(false)
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setGateSubmitting(false)
    }
  }

  function toggleItem(category: SupplyCategory, name: string) {
    setSelected(prev => {
      const next = new Map(prev)
      const key = keyFor(category, name)
      if (next.has(key)) next.delete(key)
      else next.set(key, { name, category })
      return next
    })
  }

  function addCustomItem() {
    const name = customValue.trim()
    if (!name) return
    const category = activeCategory
    const alreadyListed = [...SUGGESTED_SUPPLIES[category], ...customItems[category]].some(
      n => n.toLowerCase() === name.toLowerCase()
    )
    if (!alreadyListed) {
      setCustomItems(prev => ({ ...prev, [category]: [...prev[category], name] }))
    }
    setSelected(prev => new Map(prev).set(keyFor(category, name), { name, category }))
    setCustomValue('')
  }

  async function finish(items: SelectedItem[]) {
    if (!user) return
    setSubmitting(true)
    setError(null)
    try {
      if (items.length > 0) {
        const supabase = createClient()
        const { error: insertError } = await supabase.from('supplies').insert(
          items.map(item => ({ user_id: user.id, name: item.name, category: item.category }))
        )
        if (insertError) throw insertError
      }
      await updateProfile({ onboarding_completed: true })
      router.push('/home')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  if (authLoading || !user || profileLoading || ageLoading || (profile?.onboarding_completed && ageConfirmed)) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: 'var(--bg)' }}>
        <SpinnerIcon className="w-6 h-6 animate-spin" style={{ color: 'var(--acc)' }} />
      </div>
    )
  }

  if (step === 'gate') {
    return (
      <div className="min-h-screen flex flex-col items-center px-5 py-10" style={{ background: 'var(--bg)' }}>
        <WelcomeGate onContinue={handleGateContinue} submitting={gateSubmitting} error={gateError} />
      </div>
    )
  }

  const itemsForActive = [...SUGGESTED_SUPPLIES[activeCategory], ...customItems[activeCategory]]
  const activeLabel = SUPPLY_CATEGORIES.find(c => c.id === activeCategory)!.label

  return (
    <div className="min-h-screen flex flex-col items-center px-5 py-10" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-lg">
        {/* Wordmark */}
        <div className="flex items-center justify-center gap-2.5 mb-8">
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
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold" style={{ color: 'var(--text)' }}>
            What do you have on hand?
          </h1>
          <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Tell your Book of Shadows what&apos;s already part of your practice. It&apos;ll use this
            to personalize guidance — you can always add more later.
          </p>
        </div>

        {/* Category switcher */}
        <div
          className="grid grid-cols-4 gap-1.5 rounded-xl p-1 mb-5"
          role="tablist"
          aria-label="Supply category"
          style={{ background: 'var(--bg-input)' }}
        >
          {SUPPLY_CATEGORIES.map(({ id, label, Icon }) => {
            const active = activeCategory === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(id)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-lg text-[11px] font-medium leading-tight text-center transition-all"
                style={
                  active
                    ? { background: 'var(--bg-card)', color: 'var(--acc)', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            )
          })}
        </div>

        {/* Item chips */}
        <div className="flex flex-wrap gap-2 mb-4">
          {itemsForActive.map(name => {
            const isSelected = selected.has(keyFor(activeCategory, name))
            return (
              <button
                key={name}
                type="button"
                onClick={() => toggleItem(activeCategory, name)}
                aria-pressed={isSelected}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium border transition-colors"
                style={
                  isSelected
                    ? { background: 'var(--acc-soft)', color: 'var(--acc)', borderColor: 'var(--acc)' }
                    : { background: 'var(--bg-card)', color: 'var(--text)', borderColor: 'var(--border)' }
                }
              >
                {isSelected && <CheckCircleIcon className="w-3.5 h-3.5" />}
                {name}
              </button>
            )
          })}
        </div>

        {/* Add custom item */}
        <form onSubmit={e => { e.preventDefault(); addCustomItem() }} className="flex items-center gap-2 mb-8">
          <label htmlFor={customInputId} className="sr-only">Add your own item</label>
          <input
            id={customInputId}
            type="text"
            value={customValue}
            onChange={e => setCustomValue(e.target.value)}
            maxLength={100}
            placeholder={`Add a ${activeLabel.toLowerCase().replace(/s$/, '')}…`}
            className="flex-1 rounded-xl px-4 py-2.5 text-sm outline-none border"
            style={{ minHeight: 44, background: 'var(--bg-input)', color: 'var(--text)', borderColor: 'var(--border)' }}
          />
          <button
            type="submit"
            aria-label="Add item"
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-opacity hover:opacity-80"
            style={{ background: 'var(--acc-soft)', color: 'var(--acc)' }}
          >
            <PlusIcon className="w-4 h-4" />
          </button>
        </form>

        {/* Selected summary */}
        {selected.size > 0 && (
          <div className="mb-6">
            <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
              {selected.size} item{selected.size === 1 ? '' : 's'} selected
            </p>
            <div className="flex flex-wrap gap-1.5">
              {Array.from(selected.entries()).map(([key, item]) => (
                <span
                  key={key}
                  className="flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full text-xs font-medium"
                  style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}
                >
                  {item.name}
                  <button
                    type="button"
                    onClick={() => toggleItem(item.category, item.name)}
                    aria-label={`Remove ${item.name}`}
                    className="p-0.5 rounded-full hover:opacity-70"
                  >
                    <XIcon className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs px-3 py-2.5 rounded-lg mb-4" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => finish(Array.from(selected.values()))}
            className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-opacity disabled:opacity-70"
            style={{ minHeight: 44, background: 'var(--acc)', color: '#fff' }}
          >
            {submitting
              ? <><SpinnerIcon className="w-4 h-4 animate-spin" />Saving…</>
              : 'Save and continue'}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => finish([])}
            className="text-sm text-center transition-colors hover:underline disabled:opacity-50"
            style={{ color: 'var(--text-muted)' }}
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  )
}
