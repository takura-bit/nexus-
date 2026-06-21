import { describe, test, expect } from 'vitest'
import { localizeAgent } from '../src/lib/agentDisplay.js'
import { DEFAULT_AGENTS } from '../src/agents/defaultAgents.js'

const fakeT = (key) => `T(${key})`
const atlas = DEFAULT_AGENTS.find((a) => a.id === 'atlas')

describe('localizeAgent', () => {
  test('localizes untouched built-in fields', () => {
    const out = localizeAgent(atlas, fakeT)
    expect(out.title).toBe('T(atlasTitle)')
    expect(out.tagline).toBe('T(atlasTagline)')
    expect(out.capabilities).toBe('T(atlasCaps)')
    // identity fields stay
    expect(out.name).toBe('ATLAS')
    expect(out.systemPrompt).toBe(atlas.systemPrompt)
  })

  test('keeps user-edited fields as-is', () => {
    const edited = { ...atlas, title: 'My Custom Title' }
    expect(localizeAgent(edited, fakeT).title).toBe('My Custom Title')
    // untouched fields still localize
    expect(localizeAgent(edited, fakeT).tagline).toBe('T(atlasTagline)')
  })

  test('leaves custom (non-builtin) agents untouched', () => {
    const custom = { id: 'custom_1', name: 'X', title: 'Y', builtin: false }
    expect(localizeAgent(custom, fakeT)).toBe(custom)
  })

  test('handles null safely', () => {
    expect(localizeAgent(null, fakeT)).toBe(null)
  })
})
