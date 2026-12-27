// Checks and limits everything the browser sends to /api/advisor.

import type { AdvisorJournalNoteSummary, AdvisorReadingSummary, AdvisorRequestContext } from './context'

export type ChatMessage = { role: 'user' | 'advisor'; text: string }

// The conversation is ordinary request input, so check its shape rather
// than trust it. Returns null for anything that isn't a conversation ending
// in a message from the person.
export function parseMessages(raw: unknown): ChatMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null
  const messages: ChatMessage[] = []
  for (const m of raw) {
    if (!m || typeof m !== 'object') return null
    const { role, text } = m as Record<string, unknown>
    if ((role !== 'user' && role !== 'advisor') || typeof text !== 'string') return null
    messages.push({ role, text })
  }
  return messages[messages.length - 1].role === 'user' ? messages : null
}

const MAX_CONTEXT_READINGS = 5
const MAX_CONTEXT_NOTES = 5
const MAX_CONTEXT_NOTE_LENGTH = 400
// Dates, titles, card names and the like.
const MAX_CONTEXT_FIELD_LENGTH = 120

// One line, limited length: for short text that goes into the prompt.
export function shortText(value: string, max = MAX_CONTEXT_FIELD_LENGTH): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, max)
}

// Re-validates the client-supplied context shape rather than trusting it
// blindly — it's ordinary request-body input, not just internal state — and
// caps array/string sizes so a request can't balloon the prompt. This data
// is used for one reply and never saved by this app. The AI provider may keep
// requests for a limited time under its own policy.
export function sanitizeReadingContext(raw: unknown): AdvisorRequestContext | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const obj = raw as Record<string, unknown>

  const recentReadings: AdvisorReadingSummary[] = Array.isArray(obj.recentReadings)
    ? obj.recentReadings.slice(0, MAX_CONTEXT_READINGS).flatMap((r): AdvisorReadingSummary[] => {
        if (!r || typeof r !== 'object') return []
        const { date, spreadType, moonPhase, cards } = r as Record<string, unknown>
        if (typeof date !== 'string' || typeof spreadType !== 'string' || typeof moonPhase !== 'string' || !Array.isArray(cards)) {
          return []
        }
        return [{
          date: shortText(date),
          spreadType: shortText(spreadType),
          moonPhase: shortText(moonPhase),
          cards: cards.filter((c): c is string => typeof c === 'string').slice(0, 10).map(c => shortText(c)),
        }]
      })
    : []

  const recentJournalNotes: AdvisorJournalNoteSummary[] = Array.isArray(obj.recentJournalNotes)
    ? obj.recentJournalNotes.slice(0, MAX_CONTEXT_NOTES).flatMap((n): AdvisorJournalNoteSummary[] => {
        if (!n || typeof n !== 'object') return []
        const { date, title, mood, note } = n as Record<string, unknown>
        if (typeof date !== 'string' || typeof note !== 'string') return []
        return [{
          date: shortText(date),
          title: typeof title === 'string' ? shortText(title) : '',
          mood: typeof mood === 'string' ? shortText(mood) : null,
          note: note.slice(0, MAX_CONTEXT_NOTE_LENGTH),
        }]
      })
    : []

  if (!recentReadings.length && !recentJournalNotes.length) return undefined
  return { recentReadings, recentJournalNotes }
}
