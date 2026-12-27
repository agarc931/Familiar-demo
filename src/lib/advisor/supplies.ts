// Lets the advisor read and update the person's supply catalog.

import type Anthropic from '@anthropic-ai/sdk'
import type { createClient } from '@/lib/supabase/server'
import type { Supply, SupplyCategory } from '@/lib/supabase/types'
import { SUPPLY_CATEGORIES } from './tools'

export const MAX_SUPPLY_NAME_LENGTH = 100

export type StoredSupply = Pick<Supply, 'id' | 'name' | 'category'>

/** The only things the advisor can do to a catalog. Each throws on failure. */
export interface SupplyStore {
  list(): Promise<StoredSupply[]>
  add(name: string, category: SupplyCategory): Promise<void>
  remove(id: string): Promise<void>
}

// Uses the person's own session, so the database's row-level security
// applies here too. The user_id filters are a second layer.
export function supabaseSupplyStore(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): SupplyStore {
  return {
    async list() {
      const { data, error } = await supabase.from('supplies').select('id, name, category').eq('user_id', userId)
      if (error) throw error
      return data ?? []
    },
    async add(name, category) {
      const { error } = await supabase.from('supplies').insert({ user_id: userId, name, category })
      if (error) throw error
    },
    async remove(id) {
      const { error } = await supabase.from('supplies').delete().eq('user_id', userId).eq('id', id)
      if (error) throw error
    },
  }
}

// Exact name match, ignoring case and extra spaces. Compared here rather
// than with a database ilike(): there, %, _ and * in a name are wildcards
// (and * can't be escaped through Supabase's API), so a name of "%" would
// have matched, and deleted, everything the person owns.
async function findByName(store: SupplyStore, name: string): Promise<StoredSupply[]> {
  const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase()
  return (await store.list()).filter(s => normalize(s.name) === normalize(name))
}

type ToolOutcome = { content: string; isError: boolean }
const ok = (content: string): ToolOutcome => ({ content, isError: false })
const failed = (content: string): ToolOutcome => ({ content, isError: true })

// Runs one supply tool call and returns the plain text the model is told.
// The reply is written from this text, so it must say exactly what happened.
export async function runSupplyTool(store: SupplyStore, call: Anthropic.ToolUseBlock): Promise<ToolOutcome> {
  if (call.name === 'no_supply_change') return ok('No supply catalog change was needed for this message.')

  const args = (call.input ?? {}) as Record<string, unknown>
  const name = typeof args.name === 'string' ? args.name.trim() : ''
  if (!name) return failed('No item name was provided.')
  if (name.length > MAX_SUPPLY_NAME_LENGTH) return failed('That item name is too long. Nothing was changed.')

  try {
    const matches = await findByName(store, name)

    if (call.name === 'add_supply') {
      if (matches.length) return ok(`${name} is already in their supply catalog — no change needed.`)
      const category = SUPPLY_CATEGORIES.find(c => c === args.category) ?? 'other'
      await store.add(name, category)
      return ok(`Added ${name} (${category}) to their supply catalog.`)
    }

    if (call.name === 'remove_supply') {
      if (!matches.length) return ok(`${name} wasn't found in their supply catalog — nothing to remove.`)
      // Deleting can't be undone, so never guess between several entries.
      if (matches.length > 1) {
        const entries = matches.map(m => `${m.name} (${m.category})`).join(', ')
        return ok(`Nothing was removed: ${matches.length} entries match that name — ${entries}. Tell them so, and that they can remove the right one in My Supplies.`)
      }
      await store.remove(matches[0].id)
      return ok(`Removed ${matches[0].name} from their supply catalog.`)
    }
  } catch (err) {
    // The model never sees the database's own error text.
    console.error(`Advisor tool ${call.name} failed:`, err)
    return failed(`The supply catalog could not be reached, so nothing was changed for ${name}.`)
  }

  return failed(`Unknown action: ${call.name}`)
}
