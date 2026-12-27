import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { serverError } from '@/lib/serverError'

// Checks is_admin on the server for every request. Hiding a link in the menu
// is not a permission check.
export async function requireAdmin(): Promise<
  | { ok: true; user: User; service: ReturnType<typeof createServiceClient> }
  | { ok: false; response: Response }
> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { ok: false, response: Response.json({ error: 'Sign in to continue.' }, { status: 401 }) }
  }

  let service
  try {
    service = createServiceClient()
  } catch (err) {
    return { ok: false, response: serverError('Admin check: not configured', err) }
  }

  const { data: profile, error } = await service.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
  if (error) {
    return { ok: false, response: serverError('Admin check: database error', error) }
  }
  if (!profile?.is_admin) {
    return { ok: false, response: Response.json({ error: 'Admin access required.' }, { status: 403 }) }
  }

  return { ok: true, user, service }
}
