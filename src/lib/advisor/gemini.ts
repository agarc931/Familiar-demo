// Lets the advisor run on Google Gemini. It accepts the same request the
// Claude client does and translates it, so the prompt, tools and reply code
// don't change with the provider.

import type Anthropic from '@anthropic-ai/sdk'
import type { ModelClient } from './respond'

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
const TIMEOUT_MS = 60_000
// Gemini often answers 503 when it is busy. The Claude client retries on its own.
const RETRY_DELAYS_MS = [1000, 3000]

type GeminiPart = {
  text?: string
  thought?: boolean
  thoughtSignature?: string
  functionCall?: { id?: string; name: string; args?: Record<string, unknown> }
  functionResponse?: { id?: string; name: string; response: Record<string, unknown> }
}
type GeminiResponse = {
  candidates?: { content?: { parts?: GeminiPart[] } }[]
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number }
}

// Gemini signs its tool calls and expects the signature back with the
// result, so it travels on the tool call itself.
type SignedToolUse = Anthropic.ToolUseBlockParam & { geminiSignature?: string; geminiId?: string }

export function geminiClient(apiKey: string): ModelClient {
  return {
    messages: {
      async create(params) {
        const send = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
          method: 'POST',
          // In a header, not the address, so the key can't end up in a logged URL.
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify(toGeminiRequest(params)),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        let res = await send()
        for (const delay of RETRY_DELAYS_MS) {
          if (res.status !== 503) break
          await new Promise(resolve => setTimeout(resolve, delay))
          res = await send()
        }
        if (!res.ok) throw new Error(`Gemini returned ${res.status}: ${(await res.text()).slice(0, 500)}`)
        return fromGeminiResponse((await res.json()) as GeminiResponse)
      },
    },
  }
}

function toGeminiRequest({ system, messages, tools, tool_choice, max_tokens }: Anthropic.MessageCreateParamsNonStreaming) {
  const calls = new Map<string, SignedToolUse>()
  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: typeof m.content === 'string' ? [{ text: m.content }] : m.content.flatMap(block => toPart(block, calls)),
  }))
  const functionDeclarations = (tools as Anthropic.Tool[] | undefined)?.map(t => ({
    name: t.name, description: t.description, parametersJsonSchema: t.input_schema,
  }))
  return {
    systemInstruction: { parts: [{ text: system }] },
    contents,
    ...(functionDeclarations && {
      tools: [{ functionDeclarations }],
      toolConfig: { functionCallingConfig: { mode: tool_choice?.type === 'any' ? 'ANY' : 'AUTO' } },
    }),
    generationConfig: { maxOutputTokens: max_tokens, thinkingConfig: { thinkingLevel: 'LOW' } },
  }
}

function toPart(block: Anthropic.ContentBlockParam, calls: Map<string, SignedToolUse>): GeminiPart[] {
  if (block.type === 'text') return [{ text: block.text }]
  if (block.type === 'tool_use') {
    const call: SignedToolUse = block
    calls.set(call.id, call)
    return [{
      functionCall: { id: call.geminiId, name: call.name, args: call.input as Record<string, unknown> },
      thoughtSignature: call.geminiSignature,
    }]
  }
  if (block.type === 'tool_result') {
    const call = calls.get(block.tool_use_id)
    if (!call) return []
    return [{
      functionResponse: { id: call.geminiId, name: call.name, response: { [block.is_error ? 'error' : 'result']: block.content } },
    }]
  }
  return []
}

function fromGeminiResponse({ candidates, usageMetadata }: GeminiResponse): Anthropic.Message {
  const parts = (candidates?.[0]?.content?.parts ?? []).filter(p => !p.thought)
  const text = parts.map(p => p.text ?? '').join('')
  const toolCalls = parts.flatMap((p, i) => p.functionCall
    ? [{
        type: 'tool_use', id: p.functionCall.id ?? `call-${i}`, name: p.functionCall.name, input: p.functionCall.args ?? {},
        geminiId: p.functionCall.id, geminiSignature: p.thoughtSignature,
      }]
    : [])
  // Only the fields respond.ts reads are filled in.
  return {
    content: [...(text ? [{ type: 'text', text }] : []), ...toolCalls],
    usage: {
      input_tokens: usageMetadata?.promptTokenCount ?? 0,
      // Thinking is billed as output.
      output_tokens: (usageMetadata?.candidatesTokenCount ?? 0) + (usageMetadata?.thoughtsTokenCount ?? 0),
    },
  } as unknown as Anthropic.Message
}
