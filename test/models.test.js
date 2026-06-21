import { describe, test, expect } from 'vitest'
import { MODELS, modelShort } from '../src/lib/models.js'

describe('models', () => {
  test('exposes the three supported models', () => {
    const ids = MODELS.map((m) => m.id)
    expect(ids).toContain('claude-sonnet-4-6')
    expect(ids).toContain('claude-opus-4-8')
    expect(ids).toContain('claude-haiku-4-5-20251001')
  })

  test('every model has id, short and label', () => {
    for (const m of MODELS) {
      expect(m.id).toBeTruthy()
      expect(m.short).toBeTruthy()
      expect(m.label).toBeTruthy()
    }
  })

  test('modelShort maps an id to its short label', () => {
    expect(modelShort('claude-sonnet-4-6')).toBe('Sonnet 4.6')
  })

  test('modelShort falls back to the id when unknown', () => {
    expect(modelShort('mystery')).toBe('mystery')
  })
})
