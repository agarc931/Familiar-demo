'use client'

import { useState, useRef, useEffect, useMemo, KeyboardEvent } from 'react'
import Link from 'next/link'
import { SparkleIcon, SendIcon } from './Icons'
import { getMoonPhase, type MoonPhase } from '@/lib/moon'
import { useSupplies } from '@/hooks/useSupplies'
import { useAuth } from './AuthProvider'
import { AltarLayoutGrid, type AltarLayout } from './AltarLayoutGrid'
import { listReadings } from '@/lib/tarot/storage'
import { getCardById } from '@/lib/tarot/deck'
import { listEntries } from '@/lib/journal/storage'
import { ADVISOR_MAX_MESSAGE_CHARS } from '@/lib/advisor/limits'
import type { AdvisorRequestContext } from '@/lib/advisor/context'

type Message = { id: number; role: 'advisor' | 'user'; text: string; altarLayout?: AltarLayout }

const RECENT_READINGS_LIMIT = 5
const RECENT_NOTES_LIMIT = 5

// Deliberately loose — false positives just mean the advisor gets a bit of
// extra local context it didn't strictly need; false negatives mean it
// misses a reading the practitioner is actually asking about. Errs toward
// the former.
function mentionsTarotReading(text: string): boolean {
  return /\btarot\b|\breadings?\b|\bspreads?\b|\bcards?\b|\bdeck\b/i.test(text)
}

// Read from this device's encrypted storage only when the message mentions
// tarot, and sent with that one request. The server never saves it.
async function buildTarotContext(): Promise<AdvisorRequestContext | undefined> {
  try {
    const [readings, entries] = await Promise.all([listReadings(), listEntries()])

    const recentReadings = readings.slice(0, RECENT_READINGS_LIMIT).map(r => ({
      date: r.createdAt,
      spreadType: r.spreadType,
      moonPhase: r.moonPhase,
      cards: r.cards.map(c => {
        const card = getCardById(c.cardId)
        return `${c.position}: ${card?.name ?? c.cardId}${c.orientation === 'reversed' ? ' (reversed)' : ''}`
      }),
    }))

    const recentJournalNotes = entries
      .filter(e => e.readingNote.trim() || e.body.trim())
      .slice(0, RECENT_NOTES_LIMIT)
      .map(e => ({
        date: e.createdAt,
        title: e.title,
        mood: e.mood,
        note: (e.readingNote.trim() || e.body).slice(0, 400),
      }))

    if (!recentReadings.length && !recentJournalNotes.length) return undefined
    return { recentReadings, recentJournalNotes }
  } catch (err) {
    console.error('Could not read local tarot/journal history for advisor context:', err)
    return undefined
  }
}

function buildGreeting(moon: MoonPhase, supplyNames: string[]): string {
  const skyLine = `Good evening. The ${moon.phase.toLowerCase()} moon rises in ${moon.zodiacSign} tonight (${moon.illumination}% illuminated).`
  if (supplyNames.length > 0) {
    const preview = supplyNames.slice(0, 2).join(' and ')
    return `${skyLine}\n\nI see ${preview} in your collection. What draws your attention this evening?`
  }
  return `${skyLine}\n\nWhat draws your attention this evening?`
}

// The model writes light Markdown. Show its bold text and bullets, and leave
// everything else as plain text. React escapes it, so no HTML can get in.
function formatReply(text: string) {
  return text
    .replace(/^[ \t]*[*-][ \t]+/gm, '• ')
    .split(/\*\*(.+?)\*\*/g)
    .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))
}

function TypingDots() {
  return (
    <div className="flex gap-1 items-center py-0.5">
      {[0, 1, 2].map(i => (
        <div
          key={i}
          className="w-2 h-2 rounded-full animate-bounce"
          style={{ background: 'var(--text-muted)', animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </div>
  )
}

export function AdvisorChat({ initialPrompt }: { initialPrompt?: string }) {
  const moon = useMemo(() => getMoonPhase(), [])
  const { user, loading: authLoading } = useAuth()
  const { supplies, loading: suppliesLoading } = useSupplies()

  const [messages, setMessages] = useState<Message[]>(() => [
    { id: 0, role: 'advisor', text: buildGreeting(moon, []) },
  ])
  const [input, setInput] = useState(initialPrompt ?? '')
  const [isTyping, setIsTyping] = useState(false)
  const tooLong = input.trim().length > ADVISOR_MAX_MESSAGE_CHARS
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (authLoading || suppliesLoading) return
    setMessages(prev => {
      if (prev.length !== 1 || prev[0].id !== 0) return prev
      return [{ id: 0, role: 'advisor', text: buildGreeting(moon, supplies.map(s => s.name)) }]
    })
  }, [authLoading, suppliesLoading, supplies, moon])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  function autoResize(el: HTMLTextAreaElement) {
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }

  async function send() {
    const text = input.trim()
    if (!text || tooLong) return
    const userMessage: Message = { id: Date.now(), role: 'user', text }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
    setIsTyping(true)
    try {
      const context = mentionsTarotReading(text) ? await buildTarotContext() : undefined
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages, context }),
      })
      const data = await res.json()
      setMessages(prev => [
        ...prev,
        { id: Date.now() + 1, role: 'advisor', text: data.reply ?? data.error ?? 'Something went wrong.', altarLayout: data.altarLayout },
      ])
    } catch {
      setMessages(prev => [
        ...prev,
        { id: Date.now() + 1, role: 'advisor', text: 'I could not reach the spirit realm just now. Check your connection and try again.' },
      ])
    } finally {
      setIsTyping(false)
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--bg)' }}>
      {/* AI disclosure — also shown at sign-up (src/app/auth/page.tsx) */}
      <div
        className="px-4 py-2 text-[11px] text-center border-b shrink-0"
        style={{ background: 'var(--acc-soft)', color: 'var(--acc-strong)', borderColor: 'var(--border)' }}
      >
        The Book of Shadows is an AI advisor, not a human or a licensed professional.
      </div>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'advisor' && (
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center mr-2 mt-0.5 shrink-0 border"
                style={{ background: 'var(--acc-soft)', borderColor: 'var(--border)' }}
              >
                <SparkleIcon className="w-3 h-3" style={{ color: 'var(--acc)' } as React.CSSProperties} />
              </div>
            )}
            <div className="max-w-[80%] min-w-0">
              <div
                className="rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap"
                style={
                  msg.role === 'advisor'
                    ? { background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text)' }
                    : { background: 'var(--acc)', color: '#fff' }
                }
              >
                {msg.role === 'advisor' ? formatReply(msg.text) : msg.text}
              </div>
              {msg.altarLayout && <AltarLayoutGrid layout={msg.altarLayout} />}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center mr-2 mt-0.5 shrink-0 border"
              style={{ background: 'var(--acc-soft)', borderColor: 'var(--border)' }}
            >
              <SparkleIcon className="w-3 h-3" style={{ color: 'var(--acc)' } as React.CSSProperties} />
            </div>
            <div
              className="rounded-2xl px-4 py-3 border"
              style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
            >
              <TypingDots />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input bar — the advisor requires sign-in (see /api/advisor), so a
          signed-out visitor gets a clear way in instead of typing into a
          chat that can only ever answer with "please sign in." */}
      {!authLoading && !user ? (
        <div
          className="border-t px-4 py-3 flex items-center justify-between gap-3"
          style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Sign in to talk with the advisor.</p>
          <Link
            href="/auth"
            className="shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-80"
            style={{ background: 'var(--acc)', color: '#fff' }}
          >
            Sign in
          </Link>
        </div>
      ) : (
        <div
          className="border-t px-4 py-3 flex flex-wrap items-end gap-2"
          style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          {tooLong && (
            <p id="advisor-message-too-long" role="alert" className="w-full text-xs" style={{ color: 'var(--amber)' }}>
              That message is too long. Please shorten it to {ADVISOR_MAX_MESSAGE_CHARS.toLocaleString('en-US')} characters
              (it&apos;s {input.trim().length.toLocaleString('en-US')} now).
            </p>
          )}
          <textarea
            ref={textareaRef}
            value={input}
            rows={1}
            aria-describedby={tooLong ? 'advisor-message-too-long' : undefined}
            placeholder="Ask the Book of Shadows…"
            onChange={e => { setInput(e.target.value); autoResize(e.target) }}
            onKeyDown={onKeyDown}
            className="flex-1 resize-none rounded-xl px-4 py-3 text-sm outline-none transition-colors leading-relaxed border"
            style={{
              background: 'var(--bg-input)',
              color: 'var(--text)',
              borderColor: 'var(--border)',
            }}
          />
          <button
            onClick={send}
            disabled={tooLong}
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-opacity hover:opacity-80 disabled:opacity-40"
            style={{ background: 'var(--acc)' }}
            aria-label="Send"
          >
            <SendIcon className="w-4 h-4 text-white" />
          </button>
        </div>
      )}
    </div>
  )
}
