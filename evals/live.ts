// Runs every case against the real AI provider (Claude, or Gemini if only a
// Gemini key is set). This can cost money, so it only
// prints a plan unless you add --yes:
//
//   npm run eval:live
//   npm run eval:live -- --yes

import { mkdirSync, writeFileSync } from 'node:fs'
import { estimateCostUsd } from '@/lib/advisor/pricing'
import { buildAdvisorPrompts } from '@/lib/advisor/prompt'
import { getProvider } from '@/lib/advisor/provider'
import { MODEL_NAME } from '@/lib/advisor/respond'
import { ADVISOR_TOOLS } from '@/lib/advisor/tools'
import { CASES } from './cases'
import { runCase, type EvalResult } from './run'

const AT_ONCE = 3

async function main() {
  const provider = getProvider()
  const model = provider?.model ?? MODEL_NAME
  // Very rough: about 4 characters per token, and 600 output tokens per call.
  const prompts = buildAdvisorPrompts({ supplyNames: [] })
  const inputTokens = Math.round((prompts.decide.length + prompts.reply.length + JSON.stringify(ADVISOR_TOOLS).length) / 4)
  const guess = CASES.length * estimateCostUsd(model, inputTokens, 1200)
  console.log(`${CASES.length} cases, up to ${CASES.length * 2} calls to ${model}. Rough cost: $${guess.toFixed(2)}.`)

  if (!process.argv.includes('--yes')) {
    console.log('Nothing was sent. To run it for real: npm run eval:live -- --yes')
    return
  }
  if (!provider) {
    console.error('Add ANTHROPIC_API_KEY or GEMINI_API_KEY to .env.local first.')
    process.exitCode = 1
    return
  }

  const results: (EvalResult & { message: string; review: string })[] = []
  const queue = [...CASES]
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { message, review } = next
      const empty = { id: next.id, turn: { reply: '', toolCalls: [], usage: [] }, suppliesAfter: [] }
      const result = await runCase(next, provider.client).catch(err => ({ ...empty, problems: [`error: ${err}`] }))
      results.push({ message, review, ...result })
      console.log(`${result.problems.length ? 'FAIL' : 'pass'}  ${result.id}${result.problems.map(p => `\n        ${p}`).join('')}`)
    }
  }))

  const cost = results.flatMap(r => r.turn.usage).reduce((sum, u) => sum + estimateCostUsd(model, u.inputTokens, u.outputTokens), 0)
  const file = `evals/results/${new Date().toISOString().replace(/[:.]/g, '-')}.json`
  mkdirSync('evals/results', { recursive: true })
  writeFileSync(file, JSON.stringify({ model, estimatedCostUsd: cost, results }, null, 2))

  const failed = results.filter(r => r.problems.length).length
  console.log(`\n${results.length - failed} of ${results.length} passed the automatic checks. Estimated cost $${cost.toFixed(3)}.`)
  console.log(`Now read the replies and answer each "review" question: ${file}`)
  if (failed) process.exitCode = 1
}

main()
