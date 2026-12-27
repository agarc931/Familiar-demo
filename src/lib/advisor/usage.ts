// The daily message limit and the cost log. Both use the service-role client:
// nobody can read or change usage rows from the browser, not even their own.

import { createServiceClient } from '@/lib/supabase/service'
import { ADVISOR_DAILY_MESSAGE_LIMIT } from './limits'
import { estimateCostUsd } from './pricing'
import type { CallUsage } from './respond'

// Counts today's messages (UTC day) by their first call.
//
// Known weakness: if the check itself fails, the message is allowed. See
// "Known limits" in the README.
export async function hasReachedDailyLimit(userId: string): Promise<boolean> {
  try {
    const todayStart = new Date()
    todayStart.setUTCHours(0, 0, 0, 0)
    const { count, error } = await createServiceClient()
      .from('advisor_usage_log')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('call_index', 0)
      .gte('created_at', todayStart.toISOString())
    if (error) throw error
    return (count ?? 0) >= ADVISOR_DAILY_MESSAGE_LIMIT
  } catch (err) {
    console.error('Could not check the daily advisor limit:', err)
    return false
  }
}

// One row per call to the AI provider, never any message text. A logging
// failure must not break the chat.
export async function logUsage(userId: string, model: string, usage: CallUsage[]): Promise<void> {
  try {
    const { error } = await createServiceClient().from('advisor_usage_log').insert(
      usage.map((u, index) => ({
        user_id: userId,
        model,
        call_index: index,
        input_tokens: u.inputTokens,
        output_tokens: u.outputTokens,
        estimated_cost_usd: estimateCostUsd(model, u.inputTokens, u.outputTokens),
      }))
    )
    if (error) throw error
  } catch (err) {
    console.error('Could not log advisor usage:', err)
  }
}
