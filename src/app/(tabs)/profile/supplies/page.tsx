'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, SpinnerIcon, PlusIcon, XIcon } from '@/components/Icons'
import { useAuth } from '@/components/AuthProvider'
import { useSupplies } from '@/hooks/useSupplies'
import { SUPPLY_CATEGORIES } from '@/lib/supplyCategories'
import type { SupplyCategory } from '@/lib/supabase/types'

export default function ManageSuppliesPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const { supplies, loading, error, addSupply, removeSupply } = useSupplies()

  const [name, setName] = useState('')
  const [category, setCategory] = useState<SupplyCategory>('crystal')
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const nameId = useId()
  const categoryId = useId()

  useEffect(() => {
    if (!authLoading && !user) router.replace('/auth')
  }, [authLoading, user, router])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    setAdding(true)
    setAddError(null)
    try {
      await addSupply(trimmed, category)
      setName('')
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Could not add that item. Please try again.')
    } finally {
      setAdding(false)
    }
  }

  async function handleRemove(id: string) {
    setRemovingId(id)
    try {
      await removeSupply(id)
    } catch {
      // Leave the item in place — the list stays consistent with the server.
    } finally {
      setRemovingId(null)
    }
  }

  if (authLoading || !user) {
    return (
      <div className="flex items-center justify-center h-full" style={{ background: 'var(--bg)' }}>
        <SpinnerIcon className="w-6 h-6 animate-spin" style={{ color: 'var(--acc)' }} />
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto px-5 py-8" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-lg mx-auto">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-sm mb-5 transition-colors hover:underline"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          Back to profile
        </Link>

        <h1 className="text-2xl font-semibold mb-1" style={{ color: 'var(--text)' }}>My Supplies</h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
          Everything the advisor knows you have on hand.
        </p>

        {/* Add item */}
        <form onSubmit={handleAdd} className="flex items-center gap-2 mb-8">
          <label htmlFor={categoryId} className="sr-only">Category</label>
          <select
            id={categoryId}
            value={category}
            onChange={e => setCategory(e.target.value as SupplyCategory)}
            className="rounded-xl px-3 py-2.5 text-sm outline-none border shrink-0"
            style={{ minHeight: 44, background: 'var(--bg-input)', color: 'var(--text)', borderColor: 'var(--border)' }}
          >
            {SUPPLY_CATEGORIES.map(c => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
          <label htmlFor={nameId} className="sr-only">Item name</label>
          <input
            id={nameId}
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Add an item…"
            className="flex-1 min-w-0 rounded-xl px-4 py-2.5 text-sm outline-none border"
            style={{ minHeight: 44, background: 'var(--bg-input)', color: 'var(--text)', borderColor: 'var(--border)' }}
          />
          <button
            type="submit"
            disabled={adding || !name.trim()}
            aria-label="Add item"
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-opacity hover:opacity-80 disabled:opacity-50"
            style={{ background: 'var(--acc-soft)', color: 'var(--acc)' }}
          >
            {adding ? <SpinnerIcon className="w-4 h-4 animate-spin" /> : <PlusIcon className="w-4 h-4" />}
          </button>
        </form>

        {addError && (
          <p role="alert" className="text-xs px-3 py-2.5 rounded-lg mb-6" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
            {addError}
          </p>
        )}

        {/* List, grouped by category */}
        {loading ? (
          <div className="flex justify-center py-10">
            <SpinnerIcon className="w-5 h-5 animate-spin" style={{ color: 'var(--acc)' }} />
          </div>
        ) : error ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{error}</p>
        ) : supplies.length === 0 ? (
          <p className="text-sm text-center py-10" style={{ color: 'var(--text-muted)' }}>
            Nothing saved yet — add what&apos;s in your practice above.
          </p>
        ) : (
          <div className="flex flex-col gap-6">
            {SUPPLY_CATEGORIES.map(({ id, label, Icon }) => {
              const items = supplies.filter(s => s.category === id)
              if (items.length === 0) return null
              return (
                <div key={id}>
                  <div className="flex items-center gap-2 mb-2.5">
                    <Icon className="w-4 h-4" style={{ color: 'var(--text-muted)' } as React.CSSProperties} />
                    <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                      {label}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {items.map(item => (
                      <span
                        key={item.id}
                        className="flex items-center gap-1.5 pl-3.5 pr-2 py-2 rounded-full text-sm font-medium border"
                        style={{ background: 'var(--bg-card)', color: 'var(--text)', borderColor: 'var(--border)' }}
                      >
                        {item.name}
                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          disabled={removingId === item.id}
                          aria-label={`Remove ${item.name}`}
                          className="p-1 rounded-full hover:opacity-70 disabled:opacity-40"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {removingId === item.id
                            ? <SpinnerIcon className="w-3 h-3 animate-spin" />
                            : <XIcon className="w-3 h-3" />}
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
