import { describe, test, expect } from 'vitest'
import { conversationToMarkdown } from '../src/lib/exportChat.js'

describe('conversationToMarkdown', () => {
  test('renders title and turns with role headings', () => {
    const md = conversationToMarkdown(
      {
        title: 'My chat',
        messages: [
          { role: 'user', content: 'Hi' },
          { role: 'assistant', content: 'Hello there' }
        ]
      },
      'ATLAS'
    )
    expect(md).toContain('# My chat')
    expect(md).toContain('## You')
    expect(md).toContain('Hi')
    expect(md).toContain('## ATLAS')
    expect(md).toContain('Hello there')
  })

  test('notes attachments', () => {
    const md = conversationToMarkdown(
      { messages: [{ role: 'user', content: 'see this', attachments: [{ name: 'a.png', kind: 'image' }] }] },
      'A'
    )
    expect(md).toContain('a.png')
  })

  test('handles empty conversation', () => {
    expect(conversationToMarkdown(null)).toBe('')
  })
})
