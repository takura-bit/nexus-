// Pure, dependency-free helpers shared by the Electron main process and the
// test suite. Kept free of `electron`/`fetch` so they can be unit-tested.

// Pricing, USD per million tokens, by model.
const PRICE_BY_MODEL = {
  'claude-opus-4-8': { input: 15, output: 75, cacheWrite: 18.75, cacheRead: 1.5 },
  'claude-sonnet-4-6': { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.3 },
  'claude-haiku-4-5-20251001': { input: 1, output: 5, cacheWrite: 1.25, cacheRead: 0.1 }
}
const DEFAULT_PRICE = PRICE_BY_MODEL['claude-sonnet-4-6']

function usageCostUSD(u, model) {
  const p = PRICE_BY_MODEL[model] || DEFAULT_PRICE
  return (
    (u.input * p.input +
      u.output * p.output +
      u.cacheCreate * p.cacheWrite +
      u.cacheRead * p.cacheRead) /
    1e6
  )
}

// Sort/score value for a startup by a chosen key.
function revenueValue(s, key) {
  const r = (s && s.revenue) || {}
  if (key === 'total') return Number(r.total) || 0
  if (key === 'growth') return Number(s && s.growth30d) || 0
  return Number(r.last30Days != null ? r.last30Days : r.mrr) || 0
}

// Filter + sort a set of startup rows locally.
function filterRows(rows, { category, country, sortBy = 'revenue', limit = 10 } = {}) {
  const cat = String(category || '').trim().toLowerCase()
  const cnt = String(country || '').trim().toLowerCase()
  const matched = (Array.isArray(rows) ? rows : []).filter((s) => {
    const okCat = !cat || String(s.category || '').toLowerCase().includes(cat)
    const okCnt = !cnt || String(s.country || '').toLowerCase().includes(cnt)
    return okCat && okCnt
  })
  matched.sort((a, b) => revenueValue(b, sortBy) - revenueValue(a, sortBy))
  return matched.slice(0, Math.max(1, limit))
}

// True if a startup matches a free-text search term.
function matchStartup(s, term) {
  const t = String(term || '').trim().toLowerCase()
  if (!t) return false
  const haystack = [s.name, s.description, s.category].filter(Boolean).join(' ').toLowerCase()
  return haystack.includes(t)
}

// Slim a startup record to the fields that matter for analysis.
function slimStartup(s) {
  if (!s || typeof s !== 'object') return s
  const out = {
    name: s.name,
    slug: s.slug,
    category: s.category,
    country: s.country,
    rank: s.rank,
    revenue: s.revenue,
    customers: s.customers,
    activeSubscriptions: s.activeSubscriptions,
    growth30d: s.growth30d,
    growthMRR30d: s.growthMRR30d,
    multiple: s.multiple,
    askingPrice: s.askingPrice,
    onSale: s.onSale,
    foundedDate: s.foundedDate,
    paymentProvider: s.paymentProvider,
    description: s.description,
    website: s.website
  }
  for (const k of Object.keys(out)) {
    if (out[k] === null || out[k] === undefined) delete out[k]
  }
  return out
}

// Compact a tool result before it enters the model context.
function compactToolResult(result) {
  if (!result || typeof result !== 'object') return result
  if (result.error) return result
  if (Array.isArray(result.data)) {
    return { ...result, data: result.data.map(slimStartup) }
  }
  if (result.data && typeof result.data === 'object') {
    return { ...result, data: slimStartup(result.data) }
  }
  return result
}

module.exports = {
  PRICE_BY_MODEL,
  DEFAULT_PRICE,
  usageCostUSD,
  revenueValue,
  filterRows,
  matchStartup,
  slimStartup,
  compactToolResult
}
