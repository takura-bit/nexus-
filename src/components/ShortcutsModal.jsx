import React from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { SHORTCUTS } from '../lib/guide.js'

// Quick reference of keyboard shortcuts.
export default function ShortcutsModal({ onClose }) {
  const { t, lang } = useI18n()
  const list = SHORTCUTS[lang] || SHORTCUTS.en

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass shortcuts" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>⌨ {t('shortcuts')}</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="shortcuts__list">
          {list.map((s) => (
            <div className="shortcut-row" key={s.keys}>
              <kbd className="shortcut-keys">{s.keys}</kbd>
              <span className="shortcut-desc">{s.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
