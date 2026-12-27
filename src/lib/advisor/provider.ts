// Chooses the AI provider from the keys that are set. Claude is the default;
// Gemini is used only when there is no Claude key.

import Anthropic from '@anthropic-ai/sdk'
import { GEMINI_MODEL, geminiClient } from './gemini'
import { MODEL_NAME, type ModelClient } from './respond'

export function getProvider(): { client: ModelClient; model: string } | null {
  const { ANTHROPIC_API_KEY, GEMINI_API_KEY } = process.env
  if (ANTHROPIC_API_KEY) return { client: new Anthropic({ apiKey: ANTHROPIC_API_KEY }), model: MODEL_NAME }
  if (GEMINI_API_KEY) return { client: geminiClient(GEMINI_API_KEY), model: GEMINI_MODEL }
  return null
}
