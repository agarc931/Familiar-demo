import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { AdminDatabase } from './types'

// Skips row-level security, so it is only for server code that needs tables
// people can't reach themselves (the usage log and the admin check). The
// 'server-only' import makes the build fail if browser code imports this.
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceKey) {
    throw new Error(
      'Supabase service role is not configured. Add SUPABASE_SERVICE_ROLE_KEY to .env.local — the secret key (service_role in older projects) from the Supabase dashboard.'
    )
  }

  return createSupabaseClient<AdminDatabase>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
