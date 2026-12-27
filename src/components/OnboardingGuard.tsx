'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import { useProfile } from '@/hooks/useProfile'
import { useAgeConfirmation } from '@/hooks/useAgeConfirmation'

// Sends signed-in users who haven't finished onboarding, or haven't
// confirmed they're 18+, to /onboarding. The age check is independent of
// onboarding_completed so it also catches accounts that finished
// onboarding before that gate existed — onboarding/page.tsx shows only
// the gate step (not the supply picker again) for those. Anonymous
// visitors pass through untouched — this only gates the post-auth flow,
// not general access to the tabs.
export function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  const { profile, loading: profileLoading } = useProfile()
  const { confirmed: ageConfirmed, loading: ageLoading } = useAgeConfirmation()
  const router = useRouter()

  useEffect(() => {
    if (authLoading || profileLoading || ageLoading) return
    if (user && profile && (!profile.onboarding_completed || !ageConfirmed)) {
      router.replace('/onboarding')
    }
  }, [authLoading, profileLoading, ageLoading, user, profile, ageConfirmed, router])

  return <>{children}</>
}
