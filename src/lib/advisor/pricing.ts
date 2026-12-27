// Approximate US dollars per million tokens (each provider's own API, December
// 2026), used only to estimate cost for the usage page. Check current prices
// before budgeting with this.
const PRICING_PER_MILLION_TOKENS: Record<string, { input: number; output: number }> = {
  // Used during development.
  'gemini-2.5-flash': { input: 0.30, output: 2.50 },
  // Gemini also has a free tier, which this ignores.
  'gemini-3.5-flash-lite': { input: 0.30, output: 2.50 },
  'claude-opus-5': { input: 5.00, output: 25.00 },
  'claude-sonnet-5': { input: 2.00, output: 10.00 },
  'claude-haiku-4-5': { input: 1.00, output: 5.00 },
}

const UNKNOWN_MODEL_PRICING = { input: 0, output: 0 }

export function estimateCostUsd(model: string, inputTokens: number, outputTokens: number): number {
  const pricing = PRICING_PER_MILLION_TOKENS[model] ?? UNKNOWN_MODEL_PRICING
  return (inputTokens * pricing.input + outputTokens * pricing.output) / 1_000_000
}
