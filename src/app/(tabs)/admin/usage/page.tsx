'use client'

import { useEffect, useState } from 'react'

type UsageRow = {
  userId: string
  messageCount: number
  inputTokens: number
  outputTokens: number
  costUsd: number
  lastActiveAt: string
}
type Usage = { windowDays: number; users: UsageRow[]; totalCostUsd: number }

const formatCost = (usd: number) => `$${usd.toFixed(usd < 1 ? 4 : 2)}`

// Anyone can open this address, but /api/admin/usage only answers admins.
export default function UsagePage() {
  const [usage, setUsage] = useState<Usage | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/admin/usage')
      .then(async res => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        setUsage(data)
      })
      .catch(err => setError(err instanceof Error ? err.message : 'Could not load usage.'))
  }, [])

  const headings = ['User', 'Messages', 'Input tokens', 'Output tokens', 'Est. cost', 'Last active']

  return (
    <div className="h-full overflow-y-auto px-5 py-8" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      <h1 className="text-lg font-semibold mb-1">AI usage</h1>
      {error && <p role="alert" className="text-sm" style={{ color: 'var(--amber)' }}>{error}</p>}
      {!error && !usage && <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading…</p>}
      {usage && (
        <>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Last {usage.windowDays} days · estimated total {formatCost(usage.totalCostUsd)}. Message text is never logged.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left tabular-nums">
              <thead style={{ color: 'var(--text-muted)' }}>
                <tr>{headings.map(h => <th key={h} className="font-medium py-2 pr-4">{h}</th>)}</tr>
              </thead>
              <tbody>
                {usage.users.map(u => (
                  <tr key={u.userId} className="border-t" style={{ borderColor: 'var(--border)' }}>
                    <td className="py-2.5 pr-4">{u.userId.slice(0, 8)}…</td>
                    <td className="py-2.5 pr-4">{u.messageCount}</td>
                    <td className="py-2.5 pr-4">{u.inputTokens.toLocaleString()}</td>
                    <td className="py-2.5 pr-4">{u.outputTokens.toLocaleString()}</td>
                    <td className="py-2.5 pr-4">{formatCost(u.costUsd)}</td>
                    <td className="py-2.5 pr-4">{new Date(u.lastActiveAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {usage.users.length === 0 && <p className="text-sm py-6" style={{ color: 'var(--text-muted)' }}>No advisor use yet.</p>}
        </>
      )}
    </div>
  )
}
