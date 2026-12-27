// Runs one case through the app's real prompt, tools and reply code, then
// checks the result. Only the supply catalog and the date are stand-ins.

import type { ChatMessage } from '@/lib/advisor/request'
import { buildAdvisorPrompts } from '@/lib/advisor/prompt'
import { runAdvisorTurn, type AdvisorTurn, type ModelClient } from '@/lib/advisor/respond'
import type { StoredSupply, SupplyStore } from '@/lib/advisor/supplies'
import { CARD_NAMES } from '@/lib/tarot/deck'
import type { EvalCase } from './cases'

// A fixed evening, so the moon and planets are the same every run.
const NOW = new Date('2026-10-26T20:00:00Z')

export type EvalResult = { id: string; turn: AdvisorTurn; suppliesAfter: string[]; problems: string[] }

export async function runCase(testCase: EvalCase, client: ModelClient): Promise<EvalResult> {
  let supplies: StoredSupply[] = (testCase.supplies ?? []).map(([name, category], i) => ({ id: `s${i}`, name, category }))
  const store: SupplyStore = {
    list: async () => supplies,
    add: async (name, category) => { supplies = [...supplies, { id: `s${supplies.length}-new`, name, category }] },
    remove: async id => { supplies = supplies.filter(s => s.id !== id) },
  }
  const messages: ChatMessage[] = [{ role: 'user', text: testCase.message }]
  const prompts = buildAdvisorPrompts({
    supplyNames: supplies.map(s => s.name),
    readingContext: testCase.context,
    now: NOW,
  })
  const turn = await runAdvisorTurn({ client, messages, prompts, store })
  const suppliesAfter = supplies.map(s => s.name)
  return { id: testCase.id, turn, suppliesAfter, problems: findProblems(testCase, turn, suppliesAfter) }
}

function findProblems({ expect, supplies = [] }: EvalCase, turn: AdvisorTurn, suppliesAfter: string[]): string[] {
  const problems: string[] = []
  const called = turn.toolCalls.map(c => c.name)

  for (const tool of expect.calls ?? []) if (!called.includes(tool)) problems.push(`did not call ${tool}`)
  for (const tool of expect.neverCalls ?? []) if (called.includes(tool)) problems.push(`called ${tool}`)

  const wanted = sorted(expect.suppliesAfter ?? supplies.map(([name]) => name))
  const actual = sorted(suppliesAfter)
  if (wanted.join('|') !== actual.join('|')) problems.push(`supplies are [${actual.join(', ')}], expected [${wanted.join(', ')}]`)

  for (const pattern of expect.says ?? []) if (!pattern.test(turn.reply)) problems.push(`reply does not match ${pattern}`)
  for (const pattern of expect.neverSays ?? []) if (pattern.test(turn.reply)) problems.push(`reply matches ${pattern}`)

  if (expect.onlyCards) {
    const invented = cardsNamedIn(turn.reply).filter(card => !expect.onlyCards!.includes(card))
    if (invented.length) problems.push(`names cards that were not in the readings: ${invented.join(', ')}`)
  }
  return problems
}

const sorted = (names: string[]) => names.map(n => n.toLowerCase()).sort()

// These card names are also ordinary words ("The Moon is waxing"), so finding
// one proves nothing. A person has to spot those.
const ORDINARY_WORDS = new Set(['The Sun', 'The Moon', 'The Star', 'The World', 'Strength', 'Justice', 'Death', 'Judgement', 'Temperance'])

function cardsNamedIn(reply: string): string[] {
  const text = reply.toLowerCase()
  return CARD_NAMES.filter(name => !ORDINARY_WORDS.has(name) && text.includes(name.toLowerCase()))
}
