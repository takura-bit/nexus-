import React, { useState, useMemo } from 'react'
import { conversationToMarkdown, downloadText } from '../lib/exportChat.js'

function threadTitle(conv, t) {
  if (conv.title) return conv.title
  const firstUser = conv.messages.find((m) => m.role === 'user')
  const s = firstUser ? (firstUser.content || '').replace(/\s+/g, ' ').trim() : ''
  if (!s) return t('emptyChat')
  return s.length > 40 ? s.slice(0, 40) + '…' : s
}

export default function ThreadMenu({
  conversations,
  activeConvId,
  agentName,
  onSelect,
  onNew,
  onRename,
  onDelete,
  onTogglePin,
  onSetFolder,
  onBulkDelete,
  onClose,
  t
}) {
  const [query, setQuery] = useState('')
  const [renaming, setRenaming] = useState(null)
  const [foldering, setFoldering] = useState(null)
  const [draft, setDraft] = useState('')
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState(() => new Set())

  const toggleSel = (id) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) => {
      const inTitle = threadTitle(c, t).toLowerCase().includes(q)
      const inBody = c.messages.some((m) => (m.content || '').toLowerCase().includes(q))
      return inTitle || inBody
    })
  }, [conversations, query, t])

  // Group: pinned first, then named folders, then ungrouped.
  const groups = useMemo(() => {
    const pinned = filtered.filter((c) => c.pinned)
    const rest = filtered.filter((c) => !c.pinned)
    const byFolder = new Map()
    for (const c of rest) {
      const f = c.folder || ''
      if (!byFolder.has(f)) byFolder.set(f, [])
      byFolder.get(f).push(c)
    }
    const named = [...byFolder.keys()].filter(Boolean).sort((a, b) => a.localeCompare(b))
    const out = []
    if (pinned.length) out.push({ label: '📌 ' + t('pinned'), items: pinned })
    for (const f of named) out.push({ label: '📁 ' + f, items: byFolder.get(f) })
    if ((byFolder.get('') || []).length) out.push({ label: '', items: byFolder.get('') })
    return out
  }, [filtered, t])

  const startRename = (conv) => {
    setFoldering(null)
    setRenaming(conv.id)
    setDraft(threadTitle(conv, t))
  }
  const commitRename = (id) => {
    onRename(id, draft.trim())
    setRenaming(null)
  }
  const startFolder = (conv) => {
    setRenaming(null)
    setFoldering(conv.id)
    setDraft(conv.folder || '')
  }
  const commitFolder = (id) => {
    onSetFolder(id, draft.trim())
    setFoldering(null)
  }

  const exportConv = (conv) => {
    const md = conversationToMarkdown(conv, agentName)
    const safe = (threadTitle(conv, t) || 'chat').replace(/[^\wЀ-ӿ -]+/g, '').slice(0, 40)
    downloadText(`${safe || 'chat'}.md`, md)
  }

  return (
    <>
      <div className="thread-menu__backdrop" onClick={onClose} />
      <div className="thread-menu glass">
        <div className="thread-menu__search-row">
          <input
            className="thread-menu__search"
            placeholder={t('searchHistory')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <button
            className={'thread-menu__new' + (selecting ? ' thread-menu__new--on' : '')}
            onClick={() => {
              setSelecting((v) => !v)
              setSelected(new Set())
            }}
            title={t('selectChats')}
          >
            ☑
          </button>
          <button className="thread-menu__new" onClick={onNew} title={t('newChat')}>
            ＋
          </button>
        </div>

        {selecting && selected.size > 0 && (
          <div className="thread-menu__bulk">
            <span>{t('selectedN', { n: selected.size })}</span>
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => {
                onBulkDelete([...selected])
                setSelected(new Set())
                setSelecting(false)
              }}
            >
              🗑 {t('deleteSelected')}
            </button>
          </div>
        )}

        <div className="thread-menu__list">
          {filtered.length === 0 && (
            <div className="thread-menu__empty">{t('noResults')}</div>
          )}
          {groups.map((group, gi) => (
            <div key={gi}>
              {group.label && <div className="thread-group">{group.label}</div>}
              {group.items.map((conv) => (
                <div
                  key={conv.id}
                  className={
                    'thread-item' + (conv.id === activeConvId ? ' thread-item--active' : '')
                  }
                >
                  {renaming === conv.id || foldering === conv.id ? (
                    <input
                      className="thread-item__rename"
                      value={draft}
                      placeholder={foldering === conv.id ? t('folderName') : undefined}
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={() =>
                        foldering === conv.id ? commitFolder(conv.id) : commitRename(conv.id)
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter')
                          foldering === conv.id ? commitFolder(conv.id) : commitRename(conv.id)
                        if (e.key === 'Escape') {
                          setRenaming(null)
                          setFoldering(null)
                        }
                      }}
                      autoFocus
                    />
                  ) : (
                    <button
                      className="thread-item__main"
                      onClick={() => (selecting ? toggleSel(conv.id) : onSelect(conv.id))}
                      title={threadTitle(conv, t)}
                    >
                      {selecting && (
                        <span className="thread-item__check">
                          {selected.has(conv.id) ? '☑' : '☐'}
                        </span>
                      )}
                      <span className="thread-item__title">
                        {conv.pinned && '📌 '}
                        {threadTitle(conv, t)}
                      </span>
                      <span className="thread-item__count">{conv.messages.length}</span>
                    </button>
                  )}
                  <div className="thread-item__actions">
                    <button
                      className="thread-item__action"
                      onClick={() => onTogglePin(conv.id)}
                      title={conv.pinned ? t('unpin') : t('pin')}
                    >
                      {conv.pinned ? '📍' : '📌'}
                    </button>
                    <button
                      className="thread-item__action"
                      onClick={() => startFolder(conv)}
                      title={t('moveToFolder')}
                    >
                      📁
                    </button>
                    <button
                      className="thread-item__action"
                      onClick={() => exportConv(conv)}
                      title={t('exportMd')}
                    >
                      ⬇
                    </button>
                    <button
                      className="thread-item__action"
                      onClick={() => startRename(conv)}
                      title={t('rename')}
                    >
                      ✎
                    </button>
                    <button
                      className="thread-item__action thread-item__action--danger"
                      onClick={() => onDelete(conv.id)}
                      title={t('deleteChat')}
                    >
                      🗑
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
