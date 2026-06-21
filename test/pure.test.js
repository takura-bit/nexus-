import { describe, test, expect } from 'vitest'
import {
  usageCostUSD,
  revenueValue,
  filterRows,
  matchStartup,
  slimStartup,
  compactToolResult
} from '../electron/lib/pure.js'

describe('usageCostUSD', () => {
  test('prices Sonnet usage by the per-million rates', () => {
    const cost = usageCostUSD(
      { input: 1_000_000, output: 1_000_000, cacheCreate: 0, cacheRead: 0 },
      'claude-sonnet-4-6'
    )
    // 1M input @ $3 + 1M output @ $15
    expect(cost).toBeCloseTo(18, 6)
  })

  test('uses model-specific pricing (Opus is pricier than Haiku)', () => {
    const u = { input: 500_000, output: 200_000, cacheCreate: 0, cacheRead: 0 }
    expect(usageCostUSD(u, 'claude-opus-4-8')).toBeGreaterThan(
      usageCostUSD(u, 'claude-haiku-4-5-20251001')
    )
  })

  test('falls back to default pricing for an unknown model', () => {
    const u = { input: 1_000_000, output: 0, cacheCreate: 0, cacheRead: 0 }
    expect(usageCostUSD(u, 'nope')).toBeCloseTo(3, 6)
  })

  test('counts cache read/write tokens', () => {
    const u = { input: 0, output: 0, cacheCreate: 1_000_000, cacheRead: 1_000_000 }
    // Sonnet: cacheWrite 3.75 + cacheRead 0.3
    expect(usageCostUSD(u, 'claude-sonnet-4-6')).toBeCloseTo(4.05, 6)
  })
})

describe('revenueValue', () => {
  const s = { revenue: { last30Days: 100, mrr: 50, total: 9000 }, growth30d: 12 }
  test('defaults to last 30 days', () => expect(revenueValue(s, 'revenue')).toBe(100))
  test('falls back to mrr when last30Days missing', () =>
    expect(revenueValue({ revenue: { mrr: 42 } }, 'revenue')).toBe(42))
  test('reads total', () => expect(revenueValue(s, 'total')).toBe(9000))
  test('reads growth', () => expect(revenueValue(s, 'growth')).toBe(12))
  test('handles missing data', () => expect(revenueValue({}, 'revenue')).toBe(0))
})

describe('filterRows', () => {
  const rows = [
    { name: 'A', category: 'AI', country: 'US', revenue: { last30Days: 10 } },
    { name: 'B', category: 'AI', country: 'Poland', revenue: { last30Days: 30 } },
    { name: 'C', category: 'E-commerce', country: 'US', revenue: { last30Days: 20 } }
  ]

  test('filters by category (case-insensitive)', () => {
    const out = filterRows(rows, { category: 'ai' })
    expect(out.map((r) => r.name).sort()).toEqual(['A', 'B'])
  })

  test('filters by country', () => {
    expect(filterRows(rows, { country: 'us' }).map((r) => r.name).sort()).toEqual(['A', 'C'])
  })

  test('combines category + country', () => {
    expect(filterRows(rows, { category: 'AI', country: 'US' }).map((r) => r.name)).toEqual(['A'])
  })

  test('sorts by revenue descending', () => {
    expect(filterRows(rows, { category: 'AI' }).map((r) => r.name)).toEqual(['B', 'A'])
  })

  test('respects the limit', () => {
    expect(filterRows(rows, { country: 'us', limit: 1 })).toHaveLength(1)
  })
})

describe('matchStartup', () => {
  const s = { name: 'Notion', description: 'Docs and wikis', category: 'Productivity' }
  test('matches name', () => expect(matchStartup(s, 'notion')).toBe(true))
  test('matches description', () => expect(matchStartup(s, 'wikis')).toBe(true))
  test('matches category', () => expect(matchStartup(s, 'productivity')).toBe(true))
  test('no match', () => expect(matchStartup(s, 'crypto')).toBe(false))
  test('empty term never matches', () => expect(matchStartup(s, '  ')).toBe(false))
})

describe('slimStartup', () => {
  test('keeps relevant fields and drops null/undefined', () => {
    const out = slimStartup({
      name: 'X',
      slug: 'x',
      icon: 'should-be-dropped',
      country: null,
      revenue: { mrr: 1 }
    })
    expect(out).toEqual({ name: 'X', slug: 'x', revenue: { mrr: 1 } })
    expect(out).not.toHaveProperty('icon')
    expect(out).not.toHaveProperty('country')
  })

  test('passes through non-objects', () => {
    expect(slimStartup(null)).toBe(null)
    expect(slimStartup('s')).toBe('s')
  })
})

describe('compactToolResult', () => {
  test('slims an array payload', () => {
    const out = compactToolResult({ data: [{ name: 'A', icon: 'x' }], meta: { total: 1 } })
    expect(out.data[0]).toEqual({ name: 'A' })
    expect(out.meta).toEqual({ total: 1 })
  })

  test('slims a single object payload', () => {
    expect(compactToolResult({ data: { name: 'A', junk: null } }).data).toEqual({ name: 'A' })
  })

  test('passes errors through untouched', () => {
    const err = { error: 'boom' }
    expect(compactToolResult(err)).toBe(err)
  })
})
