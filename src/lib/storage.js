// Thin localStorage helpers for persisting agents, per-agent conversation
// history, and token/cost usage.

import { DEFAULT_AGENTS } from '../agents/defaultAgents.js'

const AGENTS_KEY = 'nexus.agents'
const LEGACY_CUSTOM_AGENTS_KEY = 'nexus.customAgents'
const CONVO_PREFIX = 'nexus.convo.'
const USAGE_PREFIX = 'nexus.usage.'
const USAGE_TOTAL_KEY = 'nexus.usage.__total__'

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    console.error('Failed to persist to localStorage', err)
  }
}

// ---- file-based store for agents + conversations (no localStorage quota) ----
// Falls back to localStorage when the Electron bridge is absent (e.g. tests).
const fileStore =
  typeof window !== 'undefined' &&
  window.nexus &&
  typeof window.nexus.loadStore === 'function'

let _store = null
function getStore() {
  if (!_store) _store = (fileStore && window.nexus.loadStore()) || {}
  return _store
}

let flushTimer = null
function flushStore() {
  if (!fileStore) return
  if (flushTimer) clearTimeout(flushTimer)
  flushTimer = setTimeout(() => {
    flushTimer = null
    window.nexus.saveStore({
      agents: _store.agents,
      conversations: _store.conversations,
      teams: _store.teams
    })
  }, 300)
}

if (fileStore && typeof window !== 'undefined') {
  // Make sure pending changes are written before the window closes.
  window.addEventListener('beforeunload', () => {
    if (_store) {
      window.nexus.saveStoreSync({
        agents: _store.agents,
        conversations: _store.conversations,
        teams: _store.teams
      })
    }
  })
}

// ---------------------------------------------------------------- agents ---
// All agents (built-in + custom) live in a single editable store, seeded from
// DEFAULT_AGENTS on first run. Built-in agents stay flagged so the UI can keep
// them from being deleted (but they remain fully editable).
function ensureBuiltins(agents) {
  const ids = new Set(agents.map((a) => a.id))
  const missing = DEFAULT_AGENTS.filter((a) => !ids.has(a.id))
  let next = missing.length ? [...agents, ...missing] : agents
  // Refresh built-in definitions when their `rev` increases (keeps user-only
  // fields like memory / custom tools / avatar intact).
  next = next.map((a) => {
    if (!a.builtin) return a
    const def = DEFAULT_AGENTS.find((d) => d.id === a.id)
    if (!def || (def.rev || 0) <= (a.rev || 0)) return a
    return {
      ...a,
      rev: def.rev || 0,
      title: def.title,
      tagline: def.tagline,
      capabilities: def.capabilities,
      color: def.color,
      systemPrompt: def.systemPrompt,
      preferredModel: def.preferredModel,
      preferredTemperature: def.preferredTemperature,
      preferredMaxTokens: def.preferredMaxTokens,
      knowledge: def.knowledge || a.knowledge
    }
  })
  return next
}

export function loadAgents() {
  if (fileStore) {
    const s = getStore()
    let agents = Array.isArray(s.agents) && s.agents.length ? s.agents : null
    if (!agents) {
      // Migrate from the previous localStorage version, else seed.
      const fromLS = read(AGENTS_KEY, null)
      if (Array.isArray(fromLS) && fromLS.length) agents = fromLS
      else {
        const legacy = read(LEGACY_CUSTOM_AGENTS_KEY, [])
        agents = [...DEFAULT_AGENTS.map((a) => ({ ...a })), ...legacy]
      }
    }
    agents = ensureBuiltins(agents)
    s.agents = agents
    flushStore()
    return agents
  }
  // localStorage fallback (tests / no bridge).
  const stored = read(AGENTS_KEY, null)
  if (Array.isArray(stored) && stored.length) {
    const merged = ensureBuiltins(stored)
    if (merged !== stored) write(AGENTS_KEY, merged)
    return merged
  }
  const legacy = read(LEGACY_CUSTOM_AGENTS_KEY, [])
  const seeded = [...DEFAULT_AGENTS.map((a) => ({ ...a })), ...legacy]
  write(AGENTS_KEY, seeded)
  return seeded
}

export function saveAgents(agents) {
  if (fileStore) {
    getStore().agents = agents
    flushStore()
    return
  }
  write(AGENTS_KEY, agents)
}

// Reset a built-in agent back to its shipped definition.
export function defaultAgentById(id) {
  const def = DEFAULT_AGENTS.find((a) => a.id === id)
  return def ? { ...def } : null
}

// --------------------------------------------------------- conversations ---
// A conversation: { id, agentId, title, messages, createdAt, updatedAt }.
// Multiple conversations per agent are supported.
const CONVERSATIONS_KEY = 'nexus.conversations'
let convSeq = 0

export function newConversation(agentId, title = '') {
  convSeq += 1
  return {
    id: `c_${Date.now()}_${convSeq}`,
    agentId,
    title,
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

function migrateLegacyConvos() {
  const migrated = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(CONVO_PREFIX)) {
        const agentId = k.slice(CONVO_PREFIX.length)
        const msgs = read(k, [])
        if (Array.isArray(msgs) && msgs.length) {
          migrated.push({
            id: `c_mig_${agentId}`,
            agentId,
            title: '',
            messages: msgs,
            createdAt: Date.now(),
            updatedAt: Date.now()
          })
        }
      }
    }
  } catch {
    /* ignore */
  }
  return migrated
}

export function loadConversations() {
  if (fileStore) {
    const s = getStore()
    if (!Array.isArray(s.conversations)) {
      const fromLS = read(CONVERSATIONS_KEY, null)
      s.conversations = Array.isArray(fromLS) ? fromLS : migrateLegacyConvos()
      flushStore()
    }
    return s.conversations
  }
  const stored = read(CONVERSATIONS_KEY, null)
  if (Array.isArray(stored)) return stored
  const migrated = migrateLegacyConvos()
  write(CONVERSATIONS_KEY, migrated)
  return migrated
}

export function saveConversations(list) {
  if (fileStore) {
    getStore().conversations = list
    flushStore()
    return
  }
  write(CONVERSATIONS_KEY, list)
}

// ----------------------------------------------------------------- teams ---
// A team: { id, name, steps: [{ agentId, instruction }] }. One request runs
// through the steps in order, each agent building on the previous output.
let teamSeq = 0
export function newTeam(name = '') {
  teamSeq += 1
  return { id: `tm_${Date.now()}_${teamSeq}`, name, steps: [] }
}

export function loadTeams() {
  if (fileStore) {
    const s = getStore()
    if (!Array.isArray(s.teams)) {
      const fromLS = read('nexus.teams', null)
      s.teams = Array.isArray(fromLS) ? fromLS : []
      flushStore()
    }
    return s.teams
  }
  return read('nexus.teams', [])
}

export function saveTeams(list) {
  if (fileStore) {
    getStore().teams = list
    flushStore()
    return
  }
  write('nexus.teams', list)
}

// ---------------------------------------------------------- model params ---
const MODEL_PARAMS_KEY = 'nexus.modelParams'
const DEFAULT_MODEL_PARAMS = {
  model: 'claude-sonnet-4-6',
  temperature: 1,
  maxTokens: 4096,
  webSearch: true,
  micDeviceId: '',
  budgetUSD: 0
}

export function loadModelParams() {
  return { ...DEFAULT_MODEL_PARAMS, ...read(MODEL_PARAMS_KEY, {}) }
}

export function saveModelParams(params) {
  write(MODEL_PARAMS_KEY, params)
}

// ----------------------------------------------------- custom templates ---
export function loadCustomTemplates() {
  return read('nexus.customTemplates', [])
}
export function saveCustomTemplates(list) {
  write('nexus.customTemplates', list)
}

// ---------------------------------------------------------------- drafts ---
const DRAFT_PREFIX = 'nexus.draft.'

export function loadDraft(convId) {
  try {
    return localStorage.getItem(DRAFT_PREFIX + convId) || ''
  } catch {
    return ''
  }
}

export function saveDraft(convId, text) {
  try {
    if (text) localStorage.setItem(DRAFT_PREFIX + convId, text)
    else localStorage.removeItem(DRAFT_PREFIX + convId)
  } catch {
    /* ignore */
  }
}

// ----------------------------------------------------------------- theme ---
const THEME_KEY = 'nexus.theme'

export function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || 'dark'
  } catch {
    return 'dark'
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    /* ignore */
  }
}

// ---------------------------------------------------------------- accent ---
const ACCENT_KEY = 'nexus.accent'

export function loadAccent() {
  try {
    return localStorage.getItem(ACCENT_KEY) || 'green'
  } catch {
    return 'green'
  }
}

export function saveAccent(accent) {
  try {
    localStorage.setItem(ACCENT_KEY, accent)
  } catch {
    /* ignore */
  }
}

// ------------------------------------------------------ background effect ---
const BGFX_KEY = 'nexus.bgfx'

export function loadBgFx() {
  try {
    return localStorage.getItem(BGFX_KEY) || 'orbs'
  } catch {
    return 'orbs'
  }
}

export function saveBgFx(fx) {
  try {
    localStorage.setItem(BGFX_KEY, fx)
  } catch {
    /* ignore */
  }
}

// -------------------------------------------------------- export / import ---
export function exportData() {
  return {
    app: 'NEXUS',
    version: 1,
    exportedAt: new Date().toISOString(),
    agents: loadAgents(),
    conversations: loadConversations(),
    teams: loadTeams(),
    modelParams: loadModelParams()
  }
}

// Drop custom-tool definitions whose URL isn't a plain http/https endpoint, so
// an imported backup can't silently install an agent that calls file:// etc.
function sanitizeImportedAgents(agents) {
  return agents
    .filter((a) => a && typeof a === 'object' && typeof a.id === 'string')
    .map((a) => {
      if (!Array.isArray(a.customTools)) return a
      const tools = a.customTools.filter((tl) => {
        try {
          const u = new URL(tl.url)
          return u.protocol === 'http:' || u.protocol === 'https:'
        } catch {
          return false
        }
      })
      return { ...a, customTools: tools }
    })
}

export function importData(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('Invalid file')
  if (Array.isArray(obj.agents)) saveAgents(sanitizeImportedAgents(obj.agents))
  if (Array.isArray(obj.conversations)) {
    saveConversations(obj.conversations.filter((c) => c && typeof c.id === 'string'))
  }
  if (Array.isArray(obj.teams)) saveTeams(obj.teams.filter((tm) => tm && typeof tm.id === 'string'))
  if (obj.modelParams && typeof obj.modelParams === 'object') saveModelParams(obj.modelParams)
}

// ----------------------------------------------------------------- usage ---
const EMPTY_USAGE = { input: 0, output: 0, cacheRead: 0, cacheCreate: 0, costUSD: 0 }

export function loadUsage(agentId) {
  return read(USAGE_PREFIX + agentId, { ...EMPTY_USAGE })
}

export function loadTotalUsage() {
  return read(USAGE_TOTAL_KEY, { ...EMPTY_USAGE })
}

function addUsage(a, b) {
  return {
    input: (a.input || 0) + (b.input || 0),
    output: (a.output || 0) + (b.output || 0),
    cacheRead: (a.cacheRead || 0) + (b.cacheRead || 0),
    cacheCreate: (a.cacheCreate || 0) + (b.cacheCreate || 0),
    costUSD: (a.costUSD || 0) + (b.costUSD || 0)
  }
}

// Add one exchange's usage to both the per-agent and global totals.
export function recordUsage(agentId, usage) {
  const next = addUsage(loadUsage(agentId), usage)
  write(USAGE_PREFIX + agentId, next)
  write(USAGE_TOTAL_KEY, addUsage(loadTotalUsage(), usage))
  return next
}

export function resetUsage(agentId) {
  write(USAGE_PREFIX + agentId, { ...EMPTY_USAGE })
}

export function resetAllUsage() {
  try {
    const keys = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(USAGE_PREFIX)) keys.push(k)
    }
    keys.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* ignore */
  }
}
