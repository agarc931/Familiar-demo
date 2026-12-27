import { TabBar } from '@/components/TabBar'
import { Sidebar } from '@/components/Sidebar'
import { OnboardingGuard } from '@/components/OnboardingGuard'

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <OnboardingGuard>
      <div className="flex flex-1 overflow-hidden" style={{ background: 'var(--bg)' }}>
        {/* Desktop sidebar */}
        <div className="hidden md:flex">
          <Sidebar />
        </div>

        {/* Content + mobile tab bar */}
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <main className="flex-1 overflow-hidden">{children}</main>
          <div className="md:hidden">
            <TabBar />
          </div>
        </div>
      </div>
    </OnboardingGuard>
  )
}
