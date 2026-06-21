import React, { useState, useMemo } from 'react'

function convTitle(conv, t) {
  if (conv.title) return conv.title
  const u = conv.messages.find((m) => m.role === 'user')
  const s = u ? (u.content || '').replace(/\s+/g, ' ').trim() : ''
  return s ? (s.length > 40 ? s.slice(0, 40) + '…' : s) : t('emptyChat')
}

function snippet(text, q) {
  const i = text.toLowerCase().indexOf(q)
  if (i === -1) return text.slice(0, 80)
  const start = Math.max(0, i - 30)
  return (start > 0 ? '…' : '') + text.slice(start, i + q.length + 50)
}

// Searches across every agent's conversations. Click a result to jump there.
export default function GlobalSearchModal({ conversations, agents, onJump, onClose, t }) {
  const [query, setQuery] = useState('')

  const agentName = (id) => agents.find((a) => a.id === id)?.name || id

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out = []
    for (const conv of conversations) {
      const inTitle = convTitle(conv, t).toLowerCase().includes(q)
      const hit = conv.messages.find((m) => (m.content || '').toLowerCase().includes(q))
      if (inTitle || hit) {
        out.push({
          conv,
          snippet: hit ? snippet(hit.content, q) : convTitle(conv, t)
        })
      }
      if (out.length >= 50) break
    }
    return out
  }, [conversations, query, t])

  return (
    <div className="palette-overlay" onClick={onClose}>
      <div className="palette glass" onClick={(e) => e.stopPropagation()}>
        <input
          className="palette__input"
          placeholder={t('searchAllPlaceholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <div className="palette__list">
          {query && results.length === 0 && (
            <div className="palette__empty">{t('noResults')}</div>
          )}
          {results.map(({ conv, snippet }) => (
            <button
              key={conv.id}
              className="palette__item"
              onClick={() => {
                onJump(conv.agentId, conv.id)
                onClose()
              }}
            >
              <span className="palette__icon">{agentName(conv.agentId).slice(0, 2).toUpperCase()}</span>
              <span className="search-result">
                <span className="search-result__title">{convTitle(conv, t)}</span>
                <span className="search-result__snippet">{snippet}</span>
              </span>
              <span className="palette__hint">{agentName(conv.agentId)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
