import { describe, test, expect, beforeEach } from 'vitest'
import {
  loadAgents,
  saveAgents,
  loadConversations,
  saveConversations,
  newConversation,
  loadModelParams,
  saveModelParams,
  loadUsage,
  recordUsage,
  resetUsage,
  loadTheme,
  saveTheme,
  exportData,
  importData
} from '../src/lib/storage.js'
import { DEFAULT_AGENTS } from '../src/agents/defaultAgents.js'

beforeEach(() => {
  localStorage.clear()
})

describe('agents', () => {
  test('seeds defaults on first load', () => {
    const agents = loadAgents()
    expect(agents.length).toBe(DEFAULT_AGENTS.length)
    expect(agents.find((a) => a.id === 'atlas')).toBeTruthy()
  })

  test('persists and reloads edits', () => {
    const agents = loadAgents()
    saveAgents(agents.map((a) => (a.id === 'atlas' ? { ...a, name: 'ATLAS-2' } : a)))
    expect(loadAgents().find((a) => a.id === 'atlas').name).toBe('ATLAS-2')
  })

  test('re-adds a missing built-in agent', () => {
    saveAgents([{ id: 'custom_1', name: 'Solo' }])
    const agents = loadAgents()
    expect(agents.find((a) => a.id === 'atlas')).toBeTruthy()
    expect(agents.find((a) => a.id === 'custom_1')).toBeTruthy()
  })
})

describe('conversations', () => {
  test('newConversation has a unique id and empty messages', () => {
    const a = newConversation('atlas')
    const b = newConversation('atlas')
    expect(a.id).not.toBe(b.id)
    expect(a.messages).toEqual([])
    expect(a.agentId).toBe('atlas')
  })

  test('saves and loads conversations', () => {
    const conv = { ...newConversation('nova'), title: 'Hi' }
    saveConversations([conv])
    const loaded = loadConversations()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].title).toBe('Hi')
  })

  test('migrates a legacy per-agent thread', () => {
    localStorage.setItem(
      'nexus.convo.atlas',
      JSON.stringify([{ role: 'user', content: 'hello' }])
    )
    const migrated = loadConversations()
    expect(migrated).toHaveLength(1)
    expect(migrated[0].agentId).toBe('atlas')
    expect(migrated[0].messages[0].content).toBe('hello')
  })
})

describe('model params', () => {
  test('returns defaults when unset', () => {
    expect(loadModelParams().model).toBe('claude-sonnet-4-6')
  })
  test('merges saved params over defaults', () => {
    saveModelParams({ temperature: 0.3 })
    const p = loadModelParams()
    expect(p.temperature).toBe(0.3)
    expect(p.model).toBe('claude-sonnet-4-6')
  })
})

describe('usage', () => {
  test('accumulates per agent and resets', () => {
    recordUsage('atlas', { input: 100, output: 50, costUSD: 0.01 })
    recordUsage('atlas', { input: 100, output: 50, costUSD: 0.01 })
    const u = loadUsage('atlas')
    expect(u.input).toBe(200)
    expect(u.output).toBe(100)
    expect(u.costUSD).toBeCloseTo(0.02, 6)
    resetUsage('atlas')
    expect(loadUsage('atlas').input).toBe(0)
  })
})

describe('theme', () => {
  test('defaults to dark and round-trips', () => {
    expect(loadTheme()).toBe('dark')
    saveTheme('light')
    expect(loadTheme()).toBe('light')
  })
})

describe('export / import', () => {
  test('round-trips agents, conversations and params', () => {
    loadAgents()
    saveConversations([newConversation('atlas')])
    saveModelParams({ model: 'claude-haiku-4-5-20251001', temperature: 1, maxTokens: 2048 })
    const dump = exportData()
    expect(dump.app).toBe('NEXUS')

    localStorage.clear()
    importData(dump)
    expect(loadModelParams().model).toBe('claude-haiku-4-5-20251001')
    expect(loadConversations()).toHaveLength(1)
  })

  test('rejects invalid payloads', () => {
    expect(() => importData(null)).toThrow()
  })
})
