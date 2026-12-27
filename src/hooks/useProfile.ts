'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/AuthProvider'
import type { Profile, ProfileUpdate } from '@/lib/supabase/types'

export function useProfile() {
  const { user } = useAuth()
  // Keyed on the id, not the user object: Supabase hands out a new object on
  // every token refresh, which would refetch for no reason.
  const userId = user?.id
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null)
      setLoading(false)
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    setError(error ? error.message : null)
    setProfile(error ? null : data)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  const updateProfile = useCallback(
    async (updates: ProfileUpdate) => {
      if (!userId) throw new Error('Not signed in.')

      const supabase = createClient()
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single()

      // Supabase returns a plain object here, not an Error, so callers that
      // check `instanceof Error` would only ever show a generic message.
      if (error) {
        console.error('Could not update profile:', error)
        throw new Error('We couldn’t save your changes. Please try again.')
      }
      setProfile(data)
      return data
    },
    [userId]
  )

  return { profile, loading, error, refetch: fetchProfile, updateProfile }
}
