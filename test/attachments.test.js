import { describe, test, expect } from 'vitest'
import { classifyFile, stripDataUrl, toApiContent } from '../src/lib/attachments.js'

describe('classifyFile', () => {
  test('detects images by mime', () =>
    expect(classifyFile({ name: 'a.png', type: 'image/png' })).toBe('image'))
  test('detects pdf', () =>
    expect(classifyFile({ name: 'a.pdf', type: 'application/pdf' })).toBe('pdf'))
  test('detects text by extension', () =>
    expect(classifyFile({ name: 'notes.md', type: '' })).toBe('text'))
  test('detects code by extension', () =>
    expect(classifyFile({ name: 'app.tsx', type: '' })).toBe('text'))
  test('flags unsupported', () =>
    expect(classifyFile({ name: 'a.exe', type: 'application/x-msdownload' })).toBe('unsupported'))
})

describe('stripDataUrl', () => {
  test('removes the data-url prefix', () =>
    expect(stripDataUrl('data:image/png;base64,ABC123')).toBe('ABC123'))
  test('passes through raw base64', () => expect(stripDataUrl('ABC123')).toBe('ABC123'))
})

describe('toApiContent', () => {
  test('returns plain string when no attachments', () => {
    expect(toApiContent({ content: 'hello' })).toBe('hello')
  })

  test('builds image block + text', () => {
    const out = toApiContent({
      content: 'what is this?',
      attachments: [
        { kind: 'image', mediaType: 'image/png', dataURL: 'data:image/png;base64,XYZ' }
      ]
    })
    expect(Array.isArray(out)).toBe(true)
    expect(out[0]).toEqual({
      type: 'image',
      source: { type: 'base64', media_type: 'image/png', data: 'XYZ' }
    })
    expect(out[1]).toEqual({ type: 'text', text: 'what is this?' })
  })

  test('builds pdf document block', () => {
    const out = toApiContent({
      content: '',
      attachments: [{ kind: 'pdf', dataURL: 'data:application/pdf;base64,PDF' }]
    })
    expect(out[0].type).toBe('document')
    expect(out[0].source.media_type).toBe('application/pdf')
    expect(out[0].source.data).toBe('PDF')
    // no trailing empty text block when content is empty
    expect(out).toHaveLength(1)
  })

  test('inlines text-file content', () => {
    const out = toApiContent({
      content: 'summarize',
      attachments: [{ kind: 'text', name: 'a.txt', text: 'file body' }]
    })
    expect(out[0].text).toContain('a.txt')
    expect(out[0].text).toContain('file body')
  })
})
