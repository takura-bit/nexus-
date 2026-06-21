// Converts a conversation to a Markdown document (pure → testable).
export function conversationToMarkdown(conv, agentName = 'Assistant') {
  if (!conv) return ''
  const title = conv.title || 'Conversation'
  const lines = [`# ${title}`, '']
  for (const m of conv.messages || []) {
    const who = m.role === 'user' ? 'You' : m.agentName || agentName
    lines.push(`## ${who}`, '')
    if (Array.isArray(m.attachments) && m.attachments.length) {
      for (const a of m.attachments) {
        lines.push(`> 📎 ${a.name || a.kind}`)
      }
      lines.push('')
    }
    lines.push(typeof m.content === 'string' ? m.content : '', '')
  }
  return lines.join('\n').trim() + '\n'
}

export function downloadText(filename, text, type = 'text/markdown') {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
