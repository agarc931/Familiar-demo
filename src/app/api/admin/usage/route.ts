import { requireAdmin } from '@/lib/adminAuth'
import { serverError } from '@/lib/serverError'

const WINDOW_DAYS = 30
// If there are ever more rows than this, the page undercounts.
const MAX_ROWS = 20_000

// Totals the usage log per person: messages, tokens and estimated cost.
export async function GET() {
  const admin = await requireAdmin()
  if (!admin.ok) return admin.response
  const { service } = admin

  const since = new Date()
  since.setDate(since.getDate() - WINDOW_DAYS)

  const { data: rows, error } = await service
    .from('advisor_usage_log')
    .select('user_id, created_at, call_index, input_tokens, output_tokens, estimated_cost_usd')
    .gte('created_at', since.toISOString())
    .order('created_at', { ascending: false })
    .limit(MAX_ROWS)
  if (error) return serverError('Usage totals', error)

  interface Agg {
    messageCount: number
    inputTokens: number
    outputTokens: number
    costUsd: number
    lastActiveAt: string
  }
  const byUser = new Map<string, Agg>()

  for (const row of rows ?? []) {
    const agg = byUser.get(row.user_id) ?? { messageCount: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, lastActiveAt: row.created_at }
    if (row.call_index === 0) agg.messageCount += 1
    agg.inputTokens += row.input_tokens
    agg.outputTokens += row.output_tokens
    agg.costUsd += row.estimated_cost_usd
    if (row.created_at > agg.lastActiveAt) agg.lastActiveAt = row.created_at
    byUser.set(row.user_id, agg)
  }

  const users = [...byUser]
    .map(([userId, totals]) => ({ userId, ...totals }))
    .sort((a, b) => b.costUsd - a.costUsd)

  const totalCostUsd = users.reduce((sum, u) => sum + u.costUsd, 0)

  return Response.json({ windowDays: WINDOW_DAYS, users, totalCostUsd })
}
