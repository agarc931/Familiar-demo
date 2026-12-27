// One advisor turn: the model decides on tools, the app runs them, then the
// model writes a reply knowing what really happened.

import type Anthropic from '@anthropic-ai/sdk'
import type { AdvisorPrompts } from './prompt'
import type { ChatMessage } from './request'
import { runSupplyTool, type SupplyStore } from './supplies'
import { ADVISOR_TOOLS, parseAltarLayout, type AltarLayout } from './tools'

// The most capable and most expensive tier the app has used. Changing it is
// one line, but forced tool use below doesn't work on every newer model:
// see "Known limits" in the README first.
export const MODEL_NAME = 'claude-opus-5'
const MAX_OUTPUT_TOKENS = 4096

// Shown when the model returns no text, for example because it declined to
// answer. Never claims that anything was done.
const EMPTY_REPLY = "I don't have an answer for that one. Could you try asking it another way?"

const NOTHING_SAVED =
  ' Their supply catalog was NOT changed this turn. Do not say it was; if they mentioned gaining or losing an item, ask them to tell you again so you can update it.'

/** The part of the Anthropic client this uses. Tests and evals can pass a stand-in. */
export type ModelClient = { messages: { create(params: Anthropic.MessageCreateParamsNonStreaming): Promise<Anthropic.Message> } }

/** Tokens used by one call to the AI provider. */
export type CallUsage = { inputTokens: number; outputTokens: number }

export type AdvisorTurn = {
  reply: string
  altarLayout?: AltarLayout
  toolCalls: { name: string; input: unknown }[]
  usage: CallUsage[]
}

export async function runAdvisorTurn({ client, messages, prompts, store }: {
  client: ModelClient
  messages: ChatMessage[]
  prompts: AdvisorPrompts
  store: SupplyStore
}): Promise<AdvisorTurn> {
  const history: Anthropic.MessageParam[] = messages.map(m => ({
    role: m.role === 'advisor' ? 'assistant' : 'user',
    content: m.text,
  }))
  // Low effort: this is a short chat reply plus a simple choice of tool.
  const settings = { model: MODEL_NAME, max_tokens: MAX_OUTPUT_TOKENS, output_config: { effort: 'low' as const } }

  // Call 1. tool_choice 'any' means the model must call a tool, so it can't
  // just say "I've added that". no_supply_change covers ordinary messages.
  const decision = await client.messages.create({
    ...settings,
    system: prompts.decide,
    tools: ADVISOR_TOOLS,
    tool_choice: { type: 'any' },
    messages: history,
  })
  const usage = [usageOf(decision)]
  const calls = decision.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
  const toolCalls = calls.map(c => ({ name: c.name, input: c.input }))
  if (calls.length === 0) return { reply: textOf(decision), toolCalls, usage }

  // 'any' can be satisfied by the altar tool alone. If the model skipped the
  // supply decision, tell it plainly that nothing was saved.
  const madeSupplyDecision = calls.some(c => c.name !== 'suggest_altar_layout')

  let altarLayout: AltarLayout | undefined
  const results: Anthropic.ToolResultBlockParam[] = []
  for (const call of calls) {
    if (call.name === 'suggest_altar_layout') {
      altarLayout = parseAltarLayout(call) ?? undefined
      results.push({
        type: 'tool_result',
        tool_use_id: call.id,
        content: `Layout diagram generated for the practitioner to see alongside your reply.${madeSupplyDecision ? '' : NOTHING_SAVED}`,
      })
    } else {
      const { content, isError } = await runSupplyTool(store, call)
      results.push({ type: 'tool_result', tool_use_id: call.id, content, is_error: isError })
    }
  }

  // Call 2. No tools offered, so this call can only write the reply.
  const answer = await client.messages.create({
    ...settings,
    system: prompts.reply,
    messages: [...history, { role: 'assistant', content: decision.content }, { role: 'user', content: results }],
  })
  usage.push(usageOf(answer))
  return { reply: textOf(answer), altarLayout, toolCalls, usage }
}

function textOf(message: Anthropic.Message): string {
  return message.content.find((b): b is Anthropic.TextBlock => b.type === 'text')?.text.trim() || EMPTY_REPLY
}

function usageOf(message: Anthropic.Message): CallUsage {
  return { inputTokens: message.usage.input_tokens, outputTokens: message.usage.output_tokens }
}
