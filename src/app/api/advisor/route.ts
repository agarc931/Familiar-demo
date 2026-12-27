import {
  ADVISOR_MAX_HISTORY_MESSAGE_CHARS,
  ADVISOR_MAX_HISTORY_MESSAGES,
  ADVISOR_MAX_MESSAGE_CHARS,
} from '@/lib/advisor/limits'
import { buildAdvisorPrompts } from '@/lib/advisor/prompt'
import { parseMessages, sanitizeReadingContext, shortText } from '@/lib/advisor/request'
import { getProvider } from '@/lib/advisor/provider'
import { runAdvisorTurn } from '@/lib/advisor/respond'
import { MAX_SUPPLY_NAME_LENGTH, supabaseSupplyStore, type SupplyStore } from '@/lib/advisor/supplies'
import { hasReachedDailyLimit, logUsage } from '@/lib/advisor/usage'
import { createClient } from '@/lib/supabase/server'

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

const MAX_PROMPT_SUPPLIES = 200

const refuse = (error: string, status: number) => Response.json({ error }, { status })

export async function POST(request: Request) {
  const provider = getProvider()
  if (!provider) {
    console.error('Neither ANTHROPIC_API_KEY nor GEMINI_API_KEY is set.')
    return refuse('The Book of Shadows is not available right now.', 500)
  }

  const body = (await request.json().catch(() => null)) as { messages?: unknown; context?: unknown } | null
  const conversation = parseMessages(body?.messages)
  if (!conversation) return refuse('That message could not be read. Please try again.', 400)

  const latest = conversation[conversation.length - 1].text
  if (!latest.trim()) return refuse('Message cannot be empty.', 400)
  if (latest.length > ADVISOR_MAX_MESSAGE_CHARS) {
    const [max, actual] = [ADVISOR_MAX_MESSAGE_CHARS, latest.length].map(n => n.toLocaleString('en-US'))
    return refuse(`That message is too long. Please keep it under ${max} characters (yours is ${actual}).`, 400)
  }

  const session = await getSession()
  if (!session) return refuse('Sign in to talk with the Book of Shadows.', 401)
  const { supabase, userId } = session

  if (!(await hasConfirmedAge(supabase, userId))) {
    return refuse('Please finish the welcome step in onboarding before using the advisor.', 403)
  }
  if (await hasReachedDailyLimit(userId)) {
    return refuse("You've reached today's message limit with the Book of Shadows. Please come back tomorrow.", 429)
  }

  // The browser resends the whole chat every turn, so cap what reaches the
  // model or cost grows with every message.
  const messages = conversation
    .filter(m => m.text.trim())
    .slice(-ADVISOR_MAX_HISTORY_MESSAGES)
    .map(m => ({ ...m, text: m.text.slice(0, ADVISOR_MAX_HISTORY_MESSAGE_CHARS) }))

  const store = supabaseSupplyStore(supabase, userId)
  const prompts = buildAdvisorPrompts({
    supplyNames: await loadSupplyNames(store),
    readingContext: sanitizeReadingContext(body?.context),
  })

  try {
    const { reply, altarLayout, usage } = await runAdvisorTurn({ client: provider.client, messages, prompts, store })
    await logUsage(userId, provider.model, usage)
    return Response.json({ reply, altarLayout })
  } catch (err) {
    console.error('AI provider error:', err)
    return refuse('The Book of Shadows could not be reached. Please try again shortly.', 502)
  }
}

async function getSession(): Promise<{ supabase: SupabaseClient; userId: string } | null> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    return user ? { supabase, userId: user.id } : null
  } catch (err) {
    console.error('Could not check who is signed in:', err)
    return null
  }
}

// If this can't be checked, the answer is no.
async function hasConfirmedAge(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await supabase.from('age_confirmations').select('user_id').eq('user_id', userId).maybeSingle()
  if (error) console.error('Could not check age confirmation:', error)
  return !error && !!data
}

// The advisor can still help without the catalog, so a failure isn't fatal.
async function loadSupplyNames(store: SupplyStore): Promise<string[]> {
  try {
    const supplies = await store.list()
    return supplies.slice(0, MAX_PROMPT_SUPPLIES).map(s => shortText(s.name, MAX_SUPPLY_NAME_LENGTH)).filter(Boolean)
  } catch (err) {
    console.error('Could not load the supply catalog for the advisor:', err)
    return []
  }
}
