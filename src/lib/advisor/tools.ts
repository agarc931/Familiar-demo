// The four tools the advisor can call, and the code that checks what it sends.

import type Anthropic from '@anthropic-ai/sdk'
import { CARD_NAMES, getCardByName } from '@/lib/tarot/deck'
import type { SupplyCategory } from '@/lib/supabase/types'

export const SUPPLY_CATEGORIES: SupplyCategory[] = ['crystal', 'herb', 'tarot_deck', 'tool', 'other']

// Lets the advisor keep the practitioner's supply catalog current just by
// talking about it — "I picked up some citrine" or "I'm out of lavender" —
// instead of requiring a trip to the Manage Supplies screen. Every mutation
// is scoped to the signed-in user's own rows and still passes through the
// same RLS policies as the manual CRUD UI (supabase/migrations/02_supplies.sql).
const SUPPLY_TOOLS: Anthropic.Tool[] = [
  {
    name: 'add_supply',
    description:
      "Add an item to the practitioner's supply catalog. Call this when they mention acquiring, buying, being gifted, or otherwise newly having a crystal, herb, tarot deck, or tool they'd want tracked — not for hypotheticals, wishlists, or supplies they're just asking about.",
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'The item name, e.g. "Citrine" or "Lavender".' },
        category: {
          type: 'string',
          enum: SUPPLY_CATEGORIES,
          description: 'Which category the item belongs to.',
        },
      },
      required: ['name', 'category'],
    },
  },
  {
    name: 'remove_supply',
    description:
      "Remove an item from the practitioner's supply catalog. Call this when they say they ran out of, used up, lost, or gave away something that was previously tracked — not for hypotheticals or supplies they never confirmed having.",
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'The item name to remove, matching how it was originally added.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'no_supply_change',
    description:
      'Call this whenever the message does NOT clearly state the practitioner has newly acquired or no longer has a specific supply — i.e. every other kind of message, including ordinary conversation, questions, hypotheticals, and wishlist mentions. Exactly one of add_supply, remove_supply, or no_supply_change must be called for every message.',
    input_schema: { type: 'object', properties: {} },
  },
]

// Structures altar-setup guidance as a compass diagram (North/Earth,
// East/Air, South/Fire, West/Water, plus an optional center) instead of
// leaving the layout buried in prose — the frontend renders this as a
// visual grid alongside the reply text. Direction-to-element pairing is
// fixed (a standard witchcraft correspondence), so the model only supplies
// which items go where, not the elements themselves.
// Card names are a separate field limited to the 78 real cards, and
// parseAltarLayout checks them again, so an invented card never gets card
// art. (Its label, and the written reply, have no such guarantee.)
const ALTAR_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    label: { type: 'string', description: 'Short item name, e.g. "Black Tourmaline" or "The Sun".' },
    cardName: {
      type: 'string',
      enum: CARD_NAMES,
      description: 'Set only when this item is a tarot card recommendation — the exact card name from the deck, matching label. Omit entirely for non-tarot items.',
    },
  },
  required: ['label'],
} as const

const ALTAR_TOOL: Anthropic.Tool = {
  name: 'suggest_altar_layout',
  description:
    "Call this whenever your reply includes altar setup or altar-refresh guidance, in addition to whichever supply-catalog function this turn requires. Structures the layout as a compass diagram. Do not call this for messages that aren't about altar setup.",
  input_schema: {
    type: 'object',
    properties: {
      north: { type: 'array', items: ALTAR_ITEM_SCHEMA, description: 'Item(s) for the North / Earth position — grounding, stability. 1-3 items.' },
      east: { type: 'array', items: ALTAR_ITEM_SCHEMA, description: 'Item(s) for the East / Air position — thought, communication, incense. 1-3 items.' },
      south: { type: 'array', items: ALTAR_ITEM_SCHEMA, description: 'Item(s) for the South / Fire position — passion, transformation, candles. 1-3 items.' },
      west: { type: 'array', items: ALTAR_ITEM_SCHEMA, description: 'Item(s) for the West / Water position — intuition, emotion, a bowl of water. 1-3 items.' },
      center: { type: 'array', items: ALTAR_ITEM_SCHEMA, description: 'Optional central item(s), e.g. a main candle or a specific tarot card.' },
    },
    required: ['north', 'east', 'south', 'west'],
  },
}

export interface AltarItem {
  label: string
  cardName?: string
}

export interface AltarLayout {
  north: AltarItem[]
  east: AltarItem[]
  south: AltarItem[]
  west: AltarItem[]
  center: AltarItem[]
}

// Re-validates cardName against the real deck rather than trusting the
// model's enum compliance blindly — normalizes to the deck's canonical
// name so client-side lookups (for artwork) always resolve.
function toAltarItems(v: unknown): AltarItem[] {
  if (!Array.isArray(v)) return []
  const items: AltarItem[] = []
  for (const entry of v) {
    if (!entry || typeof entry !== 'object') continue
    const label = 'label' in entry && typeof entry.label === 'string' ? entry.label.trim() : ''
    if (!label) continue
    const rawCardName = 'cardName' in entry && typeof entry.cardName === 'string' ? entry.cardName : undefined
    const card = rawCardName ? getCardByName(rawCardName) : undefined
    items.push(card ? { label, cardName: card.name } : { label })
  }
  return items
}

export function parseAltarLayout(call: Anthropic.ToolUseBlock): AltarLayout | null {
  const args = (call.input ?? {}) as Record<string, unknown>
  const layout: AltarLayout = {
    north: toAltarItems(args.north),
    east: toAltarItems(args.east),
    south: toAltarItems(args.south),
    west: toAltarItems(args.west),
    center: toAltarItems(args.center),
  }
  const hasContent = layout.north.length || layout.east.length || layout.south.length || layout.west.length || layout.center.length
  return hasContent ? layout : null
}

export const ADVISOR_TOOLS: Anthropic.Tool[] = [...SUPPLY_TOOLS, ALTAR_TOOL]
