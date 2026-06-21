import { describe, test, expect } from 'vitest'
import { translate, translations, LANGUAGES } from '../src/lib/i18n.jsx'

describe('translate', () => {
  test('returns the value for a known key', () => {
    expect(translate('en', 'settings')).toBe('Settings')
    expect(translate('ru', 'settings')).toBe('Настройки')
  })

  test('interpolates tokens', () => {
    const out = translate('en', 'usageTooltip', { in: '10', out: '5' })
    expect(out).toContain('10')
    expect(out).toContain('5')
  })

  test('leaves unknown tokens as placeholders', () => {
    expect(translate('en', 'usageTooltip', {})).toContain('{in}')
  })

  test('falls back to English for a missing translation', () => {
    // pass a bogus language → English dictionary
    expect(translate('xx', 'settings')).toBe('Settings')
  })

  test('falls back to the key itself when unknown', () => {
    expect(translate('en', '__nope__')).toBe('__nope__')
  })

  test('returns arrays untouched (e.g. suggestion lists)', () => {
    const v = translate('en', 'suggestionsAtlas')
    expect(Array.isArray(v)).toBe(true)
  })
})

describe('translation completeness', () => {
  test('every language is registered in LANGUAGES', () => {
    for (const code of Object.keys(translations)) {
      expect(LANGUAGES.find((l) => l.code === code)).toBeTruthy()
    }
  })

  test('ru and en define the same keys', () => {
    const en = Object.keys(translations.en).sort()
    const ru = Object.keys(translations.ru).sort()
    const missingInRu = en.filter((k) => !(k in translations.ru))
    const missingInEn = ru.filter((k) => !(k in translations.en))
    expect(missingInRu).toEqual([])
    expect(missingInEn).toEqual([])
  })
})
