'use client'

import { getCardByName } from '@/lib/tarot/deck'

export interface AltarItem {
  label: string
  cardName?: string
}

export interface AltarLayout {
  north: AltarItem[]
  east: AltarItem[]
  south: AltarItem[]
  west: AltarItem[]
  center: AltarItem[]
}

const DIRECTIONS: { key: keyof Omit<AltarLayout, 'center'>; area: string; label: string; element: string }[] = [
  { key: 'north', area: 'north', label: 'North', element: 'Earth' },
  { key: 'east', area: 'east', label: 'East', element: 'Air' },
  { key: 'south', area: 'south', label: 'South', element: 'Fire' },
  { key: 'west', area: 'west', label: 'West', element: 'Water' },
]

function ItemRow({ item }: { item: AltarItem }) {
  const card = item.cardName ? getCardByName(item.cardName) : undefined
  return (
    <div className="flex items-center gap-1.5">
      {card && (
        <img
          src={`/tarot/${card.id}.jpg`}
          alt={card.name}
          className="w-5 h-[34px] object-cover rounded-sm shrink-0"
          style={{ border: '1px solid var(--border)' }}
          draggable={false}
        />
      )}
      <span className="text-xs leading-tight text-left" style={{ color: 'var(--text)' }}>{item.label}</span>
    </div>
  )
}

function Cell({ area, label, element, items, accent }: { area: string; label: string; element?: string; items: AltarItem[]; accent?: boolean }) {
  if (items.length === 0) return <div style={{ gridArea: area }} />
  return (
    <div
      className="rounded-xl px-2 py-2.5 flex flex-col items-center gap-1 text-center min-w-0"
      style={{ gridArea: area, background: accent ? 'var(--acc-soft)' : 'var(--bg-input)' }}
    >
      <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: accent ? 'var(--acc)' : 'var(--text-muted)' }}>
        {label}{element ? ` · ${element}` : ''}
      </span>
      <div className="flex flex-col gap-1 items-start">
        {items.map((item, i) => <ItemRow key={`${item.label}-${i}`} item={item} />)}
      </div>
    </div>
  )
}

export function AltarLayoutGrid({ layout }: { layout: AltarLayout }) {
  return (
    <div className="rounded-2xl border p-4 mt-2" style={{ borderColor: 'var(--border)', background: 'var(--bg-card)' }}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-center mb-3" style={{ color: 'var(--text-muted)' }}>
        Altar layout
      </p>
      <div
        className="grid gap-2"
        style={{
          gridTemplateColumns: '1fr 1fr 1fr',
          gridTemplateAreas: `". north ." "west center east" ". south ."`,
        }}
      >
        {DIRECTIONS.map(d => (
          <Cell key={d.key} area={d.area} label={d.label} element={d.element} items={layout[d.key]} />
        ))}
        <Cell area="center" label="Center" items={layout.center} accent />
      </div>
    </div>
  )
}
