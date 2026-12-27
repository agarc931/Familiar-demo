'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/AuthProvider'
import type { Supply, SupplyCategory } from '@/lib/supabase/types'

export function useSupplies() {
  const { user } = useAuth()
  const [supplies, setSupplies] = useState<Supply[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSupplies = useCallback(async () => {
    if (!user) {
      setSupplies([])
      setLoading(false)
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('supplies')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })

    setError(error ? error.message : null)
    setSupplies(error ? [] : data ?? [])
    setLoading(false)
  }, [user])

  useEffect(() => {
    fetchSupplies()
  }, [fetchSupplies])

  const addSupply = useCallback(
    async (name: string, category: SupplyCategory) => {
      if (!user) throw new Error('Not signed in.')

      const supabase = createClient()
      const { data, error } = await supabase
        .from('supplies')
        .insert({ user_id: user.id, name, category })
        .select()
        .single()

      if (error) throw error
      setSupplies(prev => [...prev, data])
      return data
    },
    [user]
  )

  const removeSupply = useCallback(async (id: string) => {
    const supabase = createClient()
    const { error } = await supabase.from('supplies').delete().eq('id', id)
    if (error) throw error
    setSupplies(prev => prev.filter(s => s.id !== id))
  }, [])

  return { supplies, loading, error, refetch: fetchSupplies, addSupply, removeSupply }
}
