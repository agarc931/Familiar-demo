'use client'

import { useState } from 'react'
import { EyeIcon, EyeOffIcon } from './Icons'

export function PasswordInput({ id, label, value, onChange, error, autoComplete }: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  error?: string | null
  autoComplete?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium" style={{ color: 'var(--text)' }}>{label}</label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          autoComplete={autoComplete}
          required
          aria-describedby={error ? `${id}-err` : undefined}
          aria-invalid={!!error}
          className="w-full rounded-xl px-4 py-3 pr-12 text-sm outline-none transition-colors border"
          style={{
            minHeight: 44,
            background: 'var(--bg-input)',
            color: 'var(--text)',
            borderColor: error ? '#E5534B' : 'var(--border)',
          }}
        />
        <button
          type="button"
          onClick={() => setVisible(v => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors"
          style={{ color: 'var(--text-muted)' }}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
      {error && (
        <p id={`${id}-err`} role="alert" className="text-xs" style={{ color: '#E5534B' }}>{error}</p>
      )}
    </div>
  )
}
