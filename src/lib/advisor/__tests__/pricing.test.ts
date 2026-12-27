import { describe, it, expect } from 'vitest'
import { estimateCostUsd } from '@/lib/advisor/pricing'

describe('estimateCostUsd', () => {
  it('computes cost from per-million-token input/output rates', () => {
    const cost = estimateCostUsd('gemini-2.5-flash', 1_000_000, 1_000_000)
    expect(cost).toBeCloseTo(0.30 + 2.50, 6)
  })

  it('returns 0 for zero tokens', () => {
    expect(estimateCostUsd('gemini-2.5-flash', 0, 0)).toBe(0)
  })

  it('falls back to 0 pricing for an unrecognized model rather than throwing', () => {
    expect(estimateCostUsd('some-future-model', 1_000, 1_000)).toBe(0)
  })
})
