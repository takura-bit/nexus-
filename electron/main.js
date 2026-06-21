const { app, BrowserWindow, ipcMain, shell, safeStorage } = require('electron')
const path = require('path')
const fs = require('fs')
const Anthropic = require('@anthropic-ai/sdk')
const {
  usageCostUSD,
  filterRows,
  matchStartup,
  slimStartup,
  compactToolResult
} = require('./lib/pure.js')

const isDev = process.env.NODE_ENV === 'development'
const MODEL = 'claude-sonnet-4-6'
const MAX_TOKENS = 4096
const TRUSTMRR_BASE = 'https://trustmrr.com/api/v1'
// Token-saving knobs:
const MAX_HISTORY_MESSAGES = 24 // only send the most recent N turns to the API
const TOOL_RESULT_MAX_CHARS = 20000 // cap tool payloads injected into context

// Pricing and cost helpers live in ./lib/pure.js (shared with tests).

const MAX_RETRY_ATTEMPTS = 4

// Models that no longer accept the `temperature` parameter.
const NO_TEMPERATURE = new Set(['claude-opus-4-8'])

// Whether an API error is worth retrying (transient: rate limit, overload,
// gateway / network blips). Permanent errors (auth, bad request) are not.
function isRetryable(err) {
  const s = err && err.status
  if (s && [408, 409, 429, 500, 502, 503, 529].includes(s)) return true
  const msg = String((err && err.message) || '').toLowerCase()
  return (
    msg.includes('overloaded') ||
    msg.includes('network') ||
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('timeout')
  )
}

let mainWindow = null
/** Map of active streams keyed by streamId so the renderer can abort them. */
const activeStreams = new Map()

// ---------------------------------------------------------------------------
// .env handling
// In dev the .env lives at the project root. In a packaged app the project
// directory is read-only, so we keep a writable copy in userData.
// ---------------------------------------------------------------------------
function envPath() {
  return app.isPackaged
    ? path.join(app.getPath('userData'), '.env')
    : path.join(__dirname, '..', '.env')
}

function parseEnv(text) {
  const out = {}
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    out[key] = value
  }
  return out
}

function loadEnv() {
  try {
    const text = fs.readFileSync(envPath(), 'utf8')
    return parseEnv(text)
  } catch {
    return {}
  }
}

function saveEnv(values) {
  const merged = { ...loadEnv(), ...values }
  const body = Object.entries(merged)
    .map(([k, v]) => `${k}=${v ?? ''}`)
    .join('\n')
  fs.writeFileSync(envPath(), body + '\n', 'utf8')
  return merged
}

// Encrypted key storage via Electron safeStorage (OS-account bound). Falls back
// to plaintext .env only when OS encryption is unavailable.
function keysPath() {
  return app.isPackaged
    ? path.join(app.getPath('userData'), 'keys.enc')
    : path.join(__dirname, '..', 'keys.enc')
}

function loadEncryptedKeys() {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null
    const buf = fs.readFileSync(keysPath())
    return JSON.parse(safeStorage.decryptString(buf))
  } catch {
    return null
  }
}

function saveKeys(values) {
  // Merge over whatever is already stored.
  const merged = { ...getKeys(), ...values }
  if (safeStorage.isEncryptionAvailable()) {
    fs.writeFileSync(keysPath(), safeStorage.encryptString(JSON.stringify(merged)))
    // Best-effort: scrub any plaintext keys left in a legacy .env.
    try {
      const env = loadEnv()
      if (env.ANTHROPIC_API_KEY || env.TRUSTMRR_API_KEY) {
        saveEnv({ ANTHROPIC_API_KEY: '', TRUSTMRR_API_KEY: '' })
      }
    } catch {
      /* ignore */
    }
  } else {
    saveEnv(merged)
  }
  return getKeys()
}

function getKeys() {
  const env = loadEnv()
  const enc = loadEncryptedKeys() || {}
  const merged = { ...env, ...enc }
  return {
    ANTHROPIC_API_KEY: merged.ANTHROPIC_API_KEY || '',
    TRUSTMRR_API_KEY: merged.TRUSTMRR_API_KEY || ''
  }
}

// ---------------------------------------------------------------------------
// TrustMRR tools
// ---------------------------------------------------------------------------
const TRUSTMRR_TOOLS = [
  {
    name: 'fetch_leaderboard',
    description:
      'Fetch the TrustMRR leaderboard — verified startups ranked by revenue. Each entry includes name, slug, category, country, rank, revenue ({mrr, last30Days, total}), customers, growth30d, multiple and more. The response also has meta {total, page, limit, hasMore} — there are ~7,700 startups, so use page/limit to page through. Use this to see top performers and overall market trends.',
    input_schema: {
      type: 'object',
      properties: {
        limit: {
          type: 'integer',
          description: 'How many startups to return per page (default 10, max ~100).'
        },
        page: {
          type: 'integer',
          description: 'Page number (1-based) for paging deeper into the ranking.'
        }
      }
    }
  },
  {
    name: 'fetch_startup_details',
    description:
      'Fetch detailed verified data for a single startup by its slug (URL identifier), including revenue ({mrr, last30Days, total}), category, country, founded date, payment provider, growth and rank.',
    input_schema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: "The startup's slug, e.g. 'gumroad'. Get slugs from the leaderboard or search."
        }
      },
      required: ['slug']
    }
  },
  {
    name: 'search_startups',
    description:
      'Search TrustMRR for startups matching a term. The query is matched (case-insensitive) against each startup\'s name, description and category, so you can pass a product name like "notion" or a space/category like "ai", "crm", "newsletter". Note: the public API has no server-side search, so this scans the top ~300 revenue-ranked startups and filters locally — it is best for finding well-known / high-revenue companies, not the long tail.',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search term — a product name, keyword, or category/space.'
        },
        limit: { type: 'integer', description: 'Max matches to return (default 10).' }
      },
      required: ['query']
    }
  },
  {
    name: 'filter_startups',
    description:
      'Filter the leaderboard locally by category and/or country, sorted by a chosen field. Scans the top ~300 revenue-ranked startups and filters them. Use for questions like "top AI startups in the US" or "biggest e-commerce in Poland".',
    input_schema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'Category/space to match (case-insensitive substring), e.g. "AI", "E-commerce".'
        },
        country: {
          type: 'string',
          description: 'Country to match (case-insensitive substring), e.g. "US", "Poland".'
        },
        sortBy: {
          type: 'string',
          enum: ['revenue', 'total', 'growth'],
          description: 'Sort key: revenue (last 30 days, default), total (all-time), or growth (30d %).'
        },
        limit: { type: 'integer', description: 'Max results (default 10).' }
      }
    }
  },
  {
    name: 'compare_startups',
    description:
      'Fetch and compare several startups side by side by their slugs. Returns detailed records for each. Use when the user wants to compare two or more specific startups.',
    input_schema: {
      type: 'object',
      properties: {
        slugs: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of startup slugs to compare, e.g. ["gumroad", "easytools"].'
        }
      },
      required: ['slugs']
    }
  }
]

// The public endpoint only supports limit (max 50) + page, with no search or
// category filter. We page through the top-ranked startups and filter locally.
const SEARCH_PAGE_SIZE = 50
const SEARCH_MAX_PAGES = 6 // scan the top ~300 ranked startups

async function searchStartupsLocal(query, limit = 10) {
  const term = String(query || '').trim().toLowerCase()
  if (!term) return { error: 'Empty search query.' }

  const collected = []
  let scanned = 0
  for (let page = 1; page <= SEARCH_MAX_PAGES; page++) {
    const res = await trustmrrFetch('/startups', { limit: SEARCH_PAGE_SIZE, page })
    if (res?.error) return res
    const rows = Array.isArray(res?.data) ? res.data : []
    if (rows.length === 0) break
    scanned += rows.length
    for (const s of rows) {
      if (matchStartup(s, term)) collected.push(s)
    }
    if (collected.length >= limit) break
    if (res?.meta && res.meta.hasMore === false) break
  }

  return {
    data: collected.slice(0, limit),
    meta: {
      query,
      matches: collected.length,
      scanned,
      note: 'Local filter over the top revenue-ranked startups (no server-side search available).'
    }
  }
}

async function trustmrrFetch(pathname, params = {}) {
  const keys = getKeys()
  if (!keys.TRUSTMRR_API_KEY) {
    return { error: 'TRUSTMRR_API_KEY is not configured. Ask the user to add it in Settings.' }
  }
  const url = new URL(TRUSTMRR_BASE + pathname)
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
  }
  try {
    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${keys.TRUSTMRR_API_KEY}`,
        Accept: 'application/json'
      }
    })
    const text = await res.text()
    let data
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
    if (!res.ok) {
      return { error: `TrustMRR API returned ${res.status}`, body: data }
    }
    return data
  } catch (err) {
    return { error: `Network error calling TrustMRR: ${err.message}` }
  }
}

async function runTool(name, input) {
  switch (name) {
    case 'fetch_leaderboard':
      return trustmrrFetch('/startups', { limit: input.limit, page: input.page })
    case 'fetch_startup_details':
      return trustmrrFetch(`/startups/${encodeURIComponent(input.slug)}`)
    case 'search_startups':
      return searchStartupsLocal(input.query, input.limit)
    case 'filter_startups':
      return filterStartupsLocal(input)
    case 'compare_startups':
      return compareStartups(input.slugs)
    default:
      return { error: `Unknown tool: ${name}` }
  }
}

async function filterStartupsLocal({ category, country, sortBy = 'revenue', limit = 10 }) {
  if (!String(category || '').trim() && !String(country || '').trim()) {
    return { error: 'Provide at least a category or a country to filter by.' }
  }
  const collected = []
  let scanned = 0
  for (let page = 1; page <= SEARCH_MAX_PAGES; page++) {
    const res = await trustmrrFetch('/startups', { limit: SEARCH_PAGE_SIZE, page })
    if (res?.error) return res
    const rows = Array.isArray(res?.data) ? res.data : []
    if (rows.length === 0) break
    scanned += rows.length
    collected.push(...rows)
    if (res?.meta && res.meta.hasMore === false) break
  }
  const data = filterRows(collected, { category, country, sortBy, limit })
  return {
    data,
    meta: {
      category: category || null,
      country: country || null,
      sortBy,
      matches: data.length,
      scanned,
      note: 'Local filter over the top revenue-ranked startups (no server-side filtering available).'
    }
  }
}

// ---- user-defined custom tools (per agent) ----
function sanitizeToolName(name) {
  return String(name || 'tool')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64) || 'tool'
}

// Parameters a custom tool exposes = the {tokens} in its URL + body template
// (falls back to a single "query" param when there are none).
function toolParams(def) {
  const tokens = new Set()
  const re = /\{(\w+)\}/g
  for (const s of [def.url || '', def.bodyTemplate || '']) {
    let m
    while ((m = re.exec(s))) tokens.add(m[1])
  }
  return tokens.size ? [...tokens] : ['query']
}

function buildCustomToolSchemas(defs) {
  return (defs || [])
    .filter((d) => d && d.name && d.url)
    .map((d) => {
      const params = toolParams(d)
      const properties = {}
      for (const p of params) properties[p] = { type: 'string', description: `Value for "${p}".` }
      return {
        safeName: sanitizeToolName(d.name),
        def: d,
        schema: {
          name: sanitizeToolName(d.name),
          description: d.description || `Calls ${d.url}`,
          input_schema: { type: 'object', properties, required: params }
        }
      }
    })
}

function substituteTokens(str, input, mode) {
  return String(str).replace(/\{(\w+)\}/g, (_, k) => {
    const v = String(input[k] ?? '')
    if (mode === 'url') return encodeURIComponent(v)
    if (mode === 'json') return JSON.stringify(v).slice(1, -1)
    return v
  })
}

async function runCustomTool(def, input) {
  try {
    let parsed
    try {
      parsed = new URL(def.url)
    } catch {
      return { error: 'Invalid tool URL.' }
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { error: 'Only http/https tool URLs are allowed.' }
    }
    const method = (def.method || 'GET').toUpperCase()
    const hasTokens = /\{(\w+)\}/.test(def.url)
    let url = substituteTokens(def.url, input, 'url')
    if (!hasTokens && method === 'GET' && input.query != null) {
      url += (url.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(String(input.query))
    }

    const headers = { Accept: 'application/json' }
    for (const h of def.headers || []) {
      if (h && h.key) headers[h.key] = substituteTokens(h.value || '', input, 'raw')
    }

    const opts = { method, headers }
    if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json'
      opts.body = def.bodyTemplate
        ? substituteTokens(def.bodyTemplate, input, 'json')
        : JSON.stringify(input)
    }

    const res = await fetch(url, opts)
    const text = (await res.text()).slice(0, 8000)
    if (!res.ok) return { error: `Tool returned ${res.status}`, body: text.slice(0, 2000) }
    return text
  } catch (err) {
    return { error: `Custom tool error: ${err.message}` }
  }
}

async function compareStartups(slugs) {
  const list = Array.isArray(slugs) ? slugs.filter(Boolean).slice(0, 6) : []
  if (!list.length) return { error: 'Provide at least one slug to compare.' }
  const results = await Promise.all(
    list.map(async (slug) => {
      const res = await trustmrrFetch(`/startups/${encodeURIComponent(slug)}`)
      if (res?.error) return { slug, error: res.error }
      return res?.data || res
    })
  )
  return { data: results, meta: { compared: list } }
}

// slimStartup / compactToolResult live in ./lib/pure.js (shared with tests).

// ---------------------------------------------------------------------------
// Chat streaming with the Anthropic API (+ tool-use loop)
// ---------------------------------------------------------------------------
function send(streamId, channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, { streamId, ...payload })
  }
}

async function handleChat(_event, payload) {
  const { streamId, systemPrompt, messages, useTools } = payload
  const model = payload.model || MODEL
  const maxTokens = payload.maxTokens || MAX_TOKENS
  const temperature =
    typeof payload.temperature === 'number' ? payload.temperature : 1
  const keys = getKeys()

  if (!keys.ANTHROPIC_API_KEY) {
    send(streamId, 'chat:error', {
      message: 'ANTHROPIC_API_KEY is not configured. Open Settings to add it.'
    })
    return
  }

  const client = new Anthropic({ apiKey: keys.ANTHROPIC_API_KEY })
  const controller = new AbortController()
  activeStreams.set(streamId, controller)

  // Working copy of the conversation that grows as tools are used.
  // Only keep the most recent N turns so long chats don't inflate input cost.
  const trimmed = messages.slice(-MAX_HISTORY_MESSAGES)
  const convo = trimmed.map((m) => ({ role: m.role, content: m.content }))

  // Build the tool set. Anthropic's server-side web search is available to ALL
  // agents (unless disabled); TrustMRR client tools only for tool-enabled ones.
  const toolList = []
  if (payload.webSearch !== false) {
    toolList.push({ type: 'web_search_20250305', name: 'web_search', max_uses: 5 })
  }
  if (useTools) toolList.push(...TRUSTMRR_TOOLS)
  const customDefs = buildCustomToolSchemas(payload.customTools)
  for (const c of customDefs) toolList.push(c.schema)
  const tools = toolList.length ? toolList : undefined

  // Remote MCP servers (per agent) — executed by Anthropic's MCP connector.
  const mcpServers = Array.isArray(payload.mcpServers)
    ? payload.mcpServers
        .filter((s) => s && s.url)
        .map((s) => ({
          type: 'url',
          url: s.url,
          name: sanitizeToolName(s.name || 'mcp'),
          ...(s.token ? { authorization_token: s.token } : {})
        }))
    : []

  // Cache the system prompt (and, by prefix, the tools) so we don't pay to
  // re-process them on every turn of the conversation.
  const system = [
    { type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } }
  ]

  // Accumulate token usage across all turns of this exchange.
  const usage = { input: 0, output: 0, cacheRead: 0, cacheCreate: 0 }
  const addUsage = (u) => {
    if (!u) return
    usage.input += u.input_tokens || 0
    usage.output += u.output_tokens || 0
    usage.cacheRead += u.cache_read_input_tokens || 0
    usage.cacheCreate += u.cache_creation_input_tokens || 0
  }

  try {
    // Loop so the model can call tools then continue producing text.
    // Bounded to avoid runaway tool loops.
    for (let turn = 0; turn < 6; turn++) {
      // Auto-retry transient API errors (rate limit / overloaded / network) with
      // exponential backoff — but only before any text was streamed, to avoid
      // duplicating partial output.
      let finalMessage
      for (let attempt = 1; ; attempt++) {
        let emitted = false
        try {
          const stream = client.messages.stream(
            {
              model,
              max_tokens: maxTokens,
              ...(NO_TEMPERATURE.has(model) ? {} : { temperature }),
              system,
              messages: convo,
              ...(tools ? { tools } : {}),
              ...(mcpServers.length ? { mcp_servers: mcpServers } : {})
            },
            {
              signal: controller.signal,
              ...(mcpServers.length
                ? { headers: { 'anthropic-beta': 'mcp-client-2025-04-04' } }
                : {})
            }
          )
          stream.on('text', (delta) => {
            emitted = true
            send(streamId, 'chat:chunk', { delta })
          })
          finalMessage = await stream.finalMessage()
          break
        } catch (err) {
          if (controller.signal.aborted) throw err
          if (emitted || attempt >= MAX_RETRY_ATTEMPTS || !isRetryable(err)) throw err
          await new Promise((r) => setTimeout(r, 1000 * 2 ** (attempt - 1)))
        }
      }
      addUsage(finalMessage.usage)

      if (finalMessage.stop_reason === 'tool_use') {
        const toolUses = finalMessage.content.filter((b) => b.type === 'tool_use')
        // Record the assistant turn (text + tool_use blocks).
        convo.push({ role: 'assistant', content: finalMessage.content })

        const toolResults = []
        for (const tu of toolUses) {
          send(streamId, 'chat:tool', { name: tu.name, input: tu.input })
          const custom = customDefs.find((c) => c.safeName === tu.name)
          const result = custom
            ? await runCustomTool(custom.def, tu.input || {})
            : await runTool(tu.name, tu.input || {})
          toolResults.push({
            type: 'tool_result',
            tool_use_id: tu.id,
            content: JSON.stringify(compactToolResult(result)).slice(0, TOOL_RESULT_MAX_CHARS)
          })
        }
        convo.push({ role: 'user', content: toolResults })
        // Loop again so the model can use the results.
        continue
      }

      // Server-side tools (e.g. web search) can pause a long turn — resume by
      // resending with the partial assistant content appended.
      if (finalMessage.stop_reason === 'pause_turn') {
        convo.push({ role: 'assistant', content: finalMessage.content })
        continue
      }

      // Normal completion.
      send(streamId, 'chat:done', {
        usage: { ...usage, costUSD: usageCostUSD(usage, model) }
      })
      return
    }
    send(streamId, 'chat:done', {
      usage: { ...usage, costUSD: usageCostUSD(usage, model) }
    })
  } catch (err) {
    if (controller.signal.aborted) {
      send(streamId, 'chat:done', {
        aborted: true,
        usage: { ...usage, costUSD: usageCostUSD(usage, model) }
      })
    } else {
      send(streamId, 'chat:error', { message: err.message || String(err) })
    }
  } finally {
    activeStreams.delete(streamId)
  }
}

// ---------------------------------------------------------------------------
// IPC wiring
// ---------------------------------------------------------------------------
ipcMain.on('chat:send', (event, payload) => {
  if (event.sender !== mainWindow?.webContents) return
  handleChat(event, payload)
})

ipcMain.on('chat:abort', (_event, streamId) => {
  const controller = activeStreams.get(streamId)
  if (controller) controller.abort()
})

ipcMain.handle('keys:get', () => getKeys())

ipcMain.handle('keys:set', (_event, values) => saveKeys(values))

// ---- file-based data store (agents + conversations) in userData ----
// Lifts the ~5–10 MB localStorage quota and survives Chromium profile resets.
function storeFile() {
  return app.isPackaged
    ? path.join(app.getPath('userData'), 'nexus-data.json')
    : path.join(__dirname, '..', 'nexus-data.dev.json')
}
function readStore() {
  try {
    return JSON.parse(fs.readFileSync(storeFile(), 'utf8'))
  } catch {
    return null
  }
}
function writeStore(obj) {
  try {
    // Atomic-ish write: temp file then rename.
    const tmp = storeFile() + '.tmp'
    fs.writeFileSync(tmp, JSON.stringify(obj))
    fs.renameSync(tmp, storeFile())
    return true
  } catch (err) {
    console.error('Failed to write data store', err)
    return false
  }
}
ipcMain.on('store:load', (event) => {
  event.returnValue = readStore()
})
ipcMain.handle('store:save', (_event, obj) => writeStore(obj))
ipcMain.on('store:save-sync', (event, obj) => {
  event.returnValue = writeStore(obj)
})

// Generate a short conversation title with a cheap model.
ipcMain.handle('chat:title', async (_event, { messages }) => {
  const keys = getKeys()
  if (!keys.ANTHROPIC_API_KEY) return ''
  const convoText = (messages || [])
    .slice(0, 4)
    .map((m) => `${m.role}: ${typeof m.content === 'string' ? m.content : '[attachment]'}`)
    .join('\n')
    .slice(0, 2000)
  try {
    const client = new Anthropic({ apiKey: keys.ANTHROPIC_API_KEY })
    const r = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 24,
      messages: [
        {
          role: 'user',
          content:
            'Give a concise 3–5 word title (no quotes, no trailing punctuation) for this conversation, in the same language it uses:\n\n' +
            convoText
        }
      ]
    })
    return (r.content?.[0]?.text || '').trim().replace(/^["']|["']$/g, '').slice(0, 60)
  } catch {
    return ''
  }
})

// Summarize earlier conversation to compress context.
ipcMain.handle('chat:summarize', async (_event, { messages }) => {
  const keys = getKeys()
  if (!keys.ANTHROPIC_API_KEY) return ''
  const convoText = (messages || [])
    .map((m) => `${m.role}: ${typeof m.content === 'string' ? m.content : '[attachment]'}`)
    .join('\n')
    .slice(0, 30000)
  try {
    const client = new Anthropic({ apiKey: keys.ANTHROPIC_API_KEY })
    const r = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 500,
      messages: [
        {
          role: 'user',
          content:
            'Summarize the following conversation concisely but preserve key facts, decisions, names and context so it can continue seamlessly. Reply in the same language as the conversation:\n\n' +
            convoText
        }
      ]
    })
    return (r.content?.[0]?.text || '').trim()
  } catch {
    return ''
  }
})

// ---------------------------------------------------------------------------
// Window lifecycle
// ---------------------------------------------------------------------------
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0a0a0f',
    titleBarStyle: 'hiddenInset',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  // Allow microphone (for voice input) and media permissions.
  mainWindow.webContents.session.setPermissionRequestHandler((_wc, permission, cb) => {
    cb(permission === 'media' || permission === 'microphone' || permission === 'audioCapture')
  })

  // Open external links in the user's browser, not inside the app — only http(s).
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })

  // Never navigate the app window away from its own content.
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isDevUrl = isDev && url.startsWith('http://localhost:5173')
    if (!isDevUrl) event.preventDefault()
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  createWindow()

  // Check for updates only when a real release feed is configured (not the
  // placeholder), so we never hit an unknown/attacker-squattable repo.
  if (app.isPackaged) {
    try {
      const pkg = require('../package.json')
      const pub = Array.isArray(pkg.build?.publish) ? pkg.build.publish[0] : null
      const configured = pub && pub.owner && pub.owner !== 'your-github-user'
      if (configured) {
        const { autoUpdater } = require('electron-updater')
        autoUpdater.autoDownload = true
        autoUpdater.on('error', () => {})
        autoUpdater.checkForUpdatesAndNotify().catch(() => {})
      }
    } catch {
      /* electron-updater unavailable */
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
