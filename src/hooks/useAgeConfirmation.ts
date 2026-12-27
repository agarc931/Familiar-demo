'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/AuthProvider'

export function useAgeConfirmation() {
  const { user } = useAuth()
  const [confirmed, setConfirmed] = useState(false)
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    if (!user) {
      setConfirmed(false)
      setLoading(false)
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('age_confirmations')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle()
    setConfirmed(!!data)
    setLoading(false)
  }, [user])

  useEffect(() => {
    refetch()
  }, [refetch])

  // confirmed_at is set by the database default (now()), never by the
  // client — the row itself is the confirmation, so there's nothing else
  // to send.
  const confirm = useCallback(async () => {
    if (!user) throw new Error('Not signed in.')
    const supabase = createClient()
    const { error } = await supabase.from('age_confirmations').insert({ user_id: user.id })
    if (error) throw error
    setConfirmed(true)
  }, [user])

  return { confirmed, loading, confirm, refetch }
}
