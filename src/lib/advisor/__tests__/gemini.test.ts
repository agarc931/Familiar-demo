// Checks the translation to and from Gemini's format. Nothing is sent to Google.

import { afterEach, describe, expect, it, vi } from 'vitest'
import { GEMINI_MODEL } from '../gemini'
import { getProvider } from '../provider'
import { MODEL_NAME, runAdvisorTurn } from '../respond'

const reply = (parts: unknown[]) => new Response(JSON.stringify({
  candidates: [{ content: { parts } }],
  usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 20, thoughtsTokenCount: 5 },
}))

function useKeys(anthropic: string, gemini: string) {
  vi.stubEnv('ANTHROPIC_API_KEY', anthropic)
  vi.stubEnv('GEMINI_API_KEY', gemini)
}

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers() })

describe('choosing a provider', () => {
  it('prefers Claude, falls back to Gemini, and otherwise has none', () => {
    useKeys('a', 'g')
    expect(getProvider()?.model).toBe(MODEL_NAME)
    useKeys('', 'g')
    expect(getProvider()?.model).toBe(GEMINI_MODEL)
    useKeys('', '')
    expect(getProvider()).toBeNull()
  })
})

describe('a full turn on Gemini', () => {
  const turn = () => runAdvisorTurn({
    client: getProvider()!.client,
    messages: [{ role: 'advisor', text: 'Good evening.' }, { role: 'user', text: 'I bought citrine' }],
    prompts: { decide: 'decide', reply: 'reply' },
    store: { list: async () => [], add: async () => {}, remove: async () => {} },
  })

  it('forces a tool call, returns its result with the signature, then asks for text with no tools', async () => {
    useKeys('', 'g')
    const send = vi.fn()
      .mockResolvedValueOnce(reply([
        { text: 'private reasoning', thought: true },
        { functionCall: { id: 'c1', name: 'add_supply', args: { name: 'Citrine', category: 'crystal' } }, thoughtSignature: 'sig' },
      ]))
      .mockResolvedValueOnce(reply([{ text: 'Citrine is in your collection.' }]))
    vi.stubGlobal('fetch', send)

    const result = await turn()
    const [first, second] = send.mock.calls.map(([, init]) => JSON.parse(init.body))

    expect(first.toolConfig.functionCallingConfig.mode).toBe('ANY')
    expect(first.contents.map((c: { role: string }) => c.role)).toEqual(['model', 'user'])
    expect(second.tools).toBeUndefined()
    expect(second.contents.at(-2).parts[0]).toMatchObject({ functionCall: { id: 'c1', name: 'add_supply' }, thoughtSignature: 'sig' })
    expect(second.contents.at(-1).parts[0].functionResponse).toMatchObject({ id: 'c1', name: 'add_supply', response: { result: expect.stringContaining('Added Citrine') } })
    expect(result.reply).toBe('Citrine is in your collection.')
    expect(result.usage[0]).toEqual({ inputTokens: 100, outputTokens: 25 })
  })

  it('tries again when Gemini is busy', async () => {
    useKeys('', 'g')
    vi.useFakeTimers()
    const send = vi.fn()
      .mockResolvedValueOnce(new Response('busy', { status: 503 }))
      .mockResolvedValueOnce(reply([{ functionCall: { name: 'no_supply_change' } }]))
      .mockResolvedValueOnce(reply([{ text: 'Hello.' }]))
    vi.stubGlobal('fetch', send)
    const result = turn()
    await vi.runAllTimersAsync()
    expect((await result).reply).toBe('Hello.')
    expect(send).toHaveBeenCalledTimes(3)
  })

  it('keeps the key out of the address and fails on an error status', async () => {
    useKeys('', 'test-key-value')
    const send = vi.fn().mockResolvedValue(new Response('quota', { status: 429 }))
    vi.stubGlobal('fetch', send)
    await expect(turn()).rejects.toThrow('429')
    expect(send.mock.calls[0][0]).not.toContain('test-key-value')
  })
})
