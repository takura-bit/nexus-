import React, { useState, useMemo, useEffect, useRef } from 'react'

// Global command palette (Ctrl/Cmd+K): jump to agents or run quick commands.
export default function CommandPalette({ agents, commands, onClose, t }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef(null)

  const items = useMemo(() => {
    const agentItems = agents.map((a) => ({
      key: 'agent:' + a.id,
      icon: a.name.slice(0, 2).toUpperCase(),
      color: a.color,
      label: a.name,
      hint: a.title,
      run: a.run
    }))
    return [...commands, ...agentItems]
  }, [agents, commands])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        (it.hint || '').toLowerCase().includes(q)
    )
  }, [items, query])

  useEffect(() => {
    setActive(0)
  }, [query])

  const choose = (item) => {
    if (!item) return
    item.run?.()
    onClose()
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(filtered.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      choose(filtered[active])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  // Keep the active row in view.
  useEffect(() => {
    const el = listRef.current?.children[active]
    if (el) el.scrollIntoView({ block: 'nearest' })
  }, [active])

  return (
    <div className="palette-overlay" onClick={onClose}>
      <div className="palette glass" onClick={(e) => e.stopPropagation()}>
        <input
          className="palette__input"
          placeholder={t('palettePlaceholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          autoFocus
        />
        <div className="palette__list" ref={listRef}>
          {filtered.length === 0 && (
            <div className="palette__empty">{t('noResults')}</div>
          )}
          {filtered.map((item, i) => (
            <button
              key={item.key}
              className={'palette__item' + (i === active ? ' palette__item--active' : '')}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(item)}
            >
              <span
                className="palette__icon"
                style={
                  item.color
                    ? { background: item.color, color: '#fff' }
                    : undefined
                }
              >
                {item.icon}
              </span>
              <span className="palette__label">{item.label}</span>
              {item.hint && <span className="palette__hint">{item.hint}</span>}
            </button>
          ))}
        </div>
        <div className="palette__footer">
          <span>↑↓ {t('paletteNav')}</span>
          <span>↵ {t('paletteSelect')}</span>
          <span>esc {t('paletteClose')}</span>
        </div>
      </div>
    </div>
  )
}
