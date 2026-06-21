import React, { useState } from 'react'
import { useI18n } from '../lib/i18n.jsx'

// Shown on first launch (or whenever no Anthropic key is set) to walk the user
// through adding their API key.
export default function OnboardingModal({ onDone, onSkip }) {
  const { t } = useI18n()
  const [anthropicKey, setAnthropicKey] = useState('')
  const [trustmrrKey, setTrustmrrKey] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!anthropicKey.trim()) return
    setSaving(true)
    const keys = await window.nexus.setKeys({
      ANTHROPIC_API_KEY: anthropicKey.trim(),
      TRUSTMRR_API_KEY: trustmrrKey.trim()
    })
    onDone?.(keys)
  }

  return (
    <div className="modal-overlay">
      <div className="modal glass onboarding" onClick={(e) => e.stopPropagation()}>
        <div className="onboarding__logo">◈</div>
        <h2 className="onboarding__title">{t('welcomeTitle')}</h2>
        <p className="onboarding__text">{t('welcomeText')}</p>

        <label className="field">
          <span className="field__label">{t('anthropicKey')} *</span>
          <input
            type="password"
            className="field__input"
            placeholder={t('anthropicPlaceholder')}
            value={anthropicKey}
            onChange={(e) => setAnthropicKey(e.target.value)}
            autoFocus
          />
          <span className="field__hint">{t('welcomeKeyHint')}</span>
        </label>

        <label className="field">
          <span className="field__label">{t('trustmrrKey')}</span>
          <input
            type="password"
            className="field__input"
            placeholder={t('trustmrrPlaceholder')}
            value={trustmrrKey}
            onChange={(e) => setTrustmrrKey(e.target.value)}
          />
        </label>

        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={onSkip}>
            {t('welcomeSkip')}
          </button>
          <button
            className="btn btn--primary"
            onClick={save}
            disabled={!anthropicKey.trim() || saving}
          >
            {saving ? t('saving') : t('welcomeStart')}
          </button>
        </div>
      </div>
    </div>
  )
}
