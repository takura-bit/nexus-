import React, { useMemo } from 'react'

function convTitle(conv, t) {
  if (conv.title) return conv.title
  const u = conv.messages.find((m) => m.role === 'user')
  const s = u ? (u.content || '').replace(/\s+/g, ' ').trim() : ''
  return s ? (s.length > 40 ? s.slice(0, 40) + '…' : s) : t('emptyChat')
}

// Lists every bookmarked assistant answer across all chats.
export default function BookmarksModal({ conversations, agents, onJump, onClose, t }) {
  const agentName = (id) => agents.find((a) => a.id === id)?.name || id

  const items = useMemo(() => {
    const out = []
    for (const conv of conversations) {
      ;(conv.messages || []).forEach((m, i) => {
        if (m.bookmarked && typeof m.content === 'string') {
          out.push({ conv, index: i, text: m.content })
        }
      })
    }
    return out
  }, [conversations])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>★ {t('bookmarks')}</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="bookmarks__list">
          {items.length === 0 && <div className="palette__empty">{t('noBookmarks')}</div>}
          {items.map(({ conv, index, text }) => (
            <button
              key={conv.id + ':' + index}
              className="bookmark-item"
              onClick={() => {
                onJump(conv.agentId, conv.id)
                onClose()
              }}
            >
              <div className="bookmark-item__meta">
                {agentName(conv.agentId)} · {convTitle(conv, t)}
              </div>
              <div className="bookmark-item__text">
                {text.length > 240 ? text.slice(0, 240) + '…' : text}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
