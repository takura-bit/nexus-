import React, { useState, useMemo } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { GUIDE } from '../lib/guide.js'

// Full in-app user guide. Every feature explained in plain language, searchable.
export default function HelpModal({ onClose }) {
  const { t, lang } = useI18n()
  const [query, setQuery] = useState('')
  const sections = GUIDE[lang] || GUIDE.en

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return sections
    return sections
      .map((s) => ({
        ...s,
        items: s.items.filter(
          (it) =>
            it.name.toLowerCase().includes(q) ||
            it.desc.toLowerCase().includes(q) ||
            s.title.toLowerCase().includes(q)
        )
      }))
      .filter((s) => s.items.length > 0)
  }, [sections, query])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass help" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>📘 {t('helpTitle')}</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        <p className="modal__hint">{t('helpIntro')}</p>

        <input
          className="field__input help__search"
          placeholder={t('helpSearch')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />

        <div className="help__body">
          {filtered.length === 0 && <div className="palette__empty">{t('noResults')}</div>}
          {filtered.map((section) => (
            <section className="help__section" key={section.title}>
              <h3 className="help__section-title">
                {section.icon} {section.title}
              </h3>
              <div className="help__items">
                {section.items.map((it) => (
                  <div className="help__item" key={it.name}>
                    <div className="help__item-name">{it.name}</div>
                    <div className="help__item-desc">{it.desc}</div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
