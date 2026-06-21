import React, { useState, useEffect, useRef } from 'react'
import { useI18n, LANGUAGES } from '../lib/i18n.jsx'
import { exportData, importData } from '../lib/storage.js'
import { MODELS } from '../lib/models.js'

// Accent presets mirror the data-accent rules in global.css.
const ACCENT_OPTIONS = [
  { id: 'green', color: '#00ff88', labelKey: 'accentGreen' },
  { id: 'mint', color: '#3ddc97', labelKey: 'accentMint' },
  { id: 'cyan', color: '#22d3ee', labelKey: 'accentCyan' },
  { id: 'indigo', color: '#6c63ff', labelKey: 'accentIndigo' },
  { id: 'amber', color: '#f5b544', labelKey: 'accentAmber' }
]

// Animated chat-background effects (see data-bgfx rules in global.css).
const BGFX_OPTIONS = [
  { id: 'orbs', labelKey: 'bgOrbs' },
  { id: 'nodes', labelKey: 'bgNodes' },
  { id: 'particles', labelKey: 'bgParticles' },
  { id: 'rain', labelKey: 'bgRain' },
  { id: 'aurora', labelKey: 'bgAurora' }
]

function downloadFile(name, text, type) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export default function SettingsModal({
  onClose,
  onSaved,
  modelParams,
  onSaveModelParams,
  onImported,
  theme,
  onSetTheme,
  accent,
  onSetAccent,
  bgfx,
  onSetBgFx
}) {
  const { t, lang, setLang } = useI18n()
  const [anthropicKey, setAnthropicKey] = useState('')
  const [trustmrrKey, setTrustmrrKey] = useState('')
  const [params, setParams] = useState(modelParams)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [mics, setMics] = useState([])
  const [tab, setTab] = useState('appearance')
  const fileRef = useRef(null)

  const TABS = [
    { id: 'appearance', label: t('tabAppearance') },
    { id: 'model', label: t('tabModel') },
    { id: 'data', label: t('tabData') }
  ]

  useEffect(() => {
    window.nexus.getKeys().then((keys) => {
      setAnthropicKey(keys?.ANTHROPIC_API_KEY || '')
      setTrustmrrKey(keys?.TRUSTMRR_API_KEY || '')
      setLoading(false)
    })
  }, [])

  const enumerateMics = async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices()
      setMics(list.filter((d) => d.kind === 'audioinput'))
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    enumerateMics()
  }, [])

  const grantMic = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      s.getTracks().forEach((tr) => tr.stop())
      await enumerateMics()
    } catch {
      /* ignore */
    }
  }

  const save = async () => {
    setStatus(t('saving'))
    const keys = await window.nexus.setKeys({
      ANTHROPIC_API_KEY: anthropicKey.trim(),
      TRUSTMRR_API_KEY: trustmrrKey.trim()
    })
    onSaveModelParams?.(params)
    setStatus(t('saved'))
    onSaved?.(keys)
    setTimeout(() => onClose(), 600)
  }

  const setParam = (key, value) => setParams((p) => ({ ...p, [key]: value }))

  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10)
    downloadFile(
      `nexus-backup-${stamp}.json`,
      JSON.stringify(exportData(), null, 2),
      'application/json'
    )
  }

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!window.confirm(t('confirmImport'))) {
      e.target.value = ''
      return
    }
    try {
      const text = await file.text()
      importData(JSON.parse(text))
      onImported?.()
      setStatus(t('imported'))
      setTimeout(() => onClose(), 700)
    } catch (err) {
      setStatus(t('importError'))
    } finally {
      e.target.value = ''
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>{t('settings')}</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="settings-tabs">
          {TABS.map((tb) => (
            <button
              key={tb.id}
              className={'settings-tab' + (tab === tb.id ? ' settings-tab--active' : '')}
              onClick={() => setTab(tb.id)}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {tab === 'appearance' && (
        <>
        <div className="field">
          <span className="field__label">{t('language')}</span>
          <div className="lang-toggle">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                className={'lang-option' + (l.code === lang ? ' lang-option--active' : '')}
                onClick={() => setLang(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field__label">{t('theme')}</span>
          <div className="lang-toggle">
            <button
              className={'lang-option' + (theme === 'dark' ? ' lang-option--active' : '')}
              onClick={() => onSetTheme('dark')}
            >
              🌙 {t('themeDark')}
            </button>
            <button
              className={'lang-option' + (theme === 'light' ? ' lang-option--active' : '')}
              onClick={() => onSetTheme('light')}
            >
              ☀ {t('themeLight')}
            </button>
          </div>
        </div>

        <div className="field">
          <span className="field__label">{t('accent')}</span>
          <div className="accent-picker">
            {ACCENT_OPTIONS.map((a) => (
              <button
                key={a.id}
                className={'accent-swatch' + (accent === a.id ? ' accent-swatch--active' : '')}
                onClick={() => onSetAccent(a.id)}
                title={t(a.labelKey)}
                aria-label={t(a.labelKey)}
                style={{ '--sw': a.color }}
              >
                <span className="accent-swatch__dot" />
                <span className="accent-swatch__name">{t(a.labelKey)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field__label">{t('bgEffect')}</span>
          <div className="bgfx-picker">
            {BGFX_OPTIONS.map((o) => (
              <button
                key={o.id}
                className={'lang-option' + (bgfx === o.id ? ' lang-option--active' : '')}
                onClick={() => onSetBgFx(o.id)}
              >
                {t(o.labelKey)}
              </button>
            ))}
          </div>
        </div>
        </>
        )}

        {tab === 'model' && (
        <>
        {/* ---- Model parameters ---- */}
        <div className="settings-section-label">{t('modelSection')}</div>

        <label className="field">
          <span className="field__label">{t('modelChoice')}</span>
          <select
            className="field__input"
            value={params.model}
            onChange={(e) => setParam('model', e.target.value)}
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">
            {t('temperature')}: {Number(params.temperature).toFixed(2)}
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={params.temperature}
            onChange={(e) => setParam('temperature', Number(e.target.value))}
            className="field__range"
          />
          <span className="field__hint">{t('temperatureHint')}</span>
        </label>

        <label className="field">
          <span className="field__label">{t('maxTokens')}</span>
          <input
            type="number"
            min="256"
            max="8192"
            step="256"
            className="field__input"
            value={params.maxTokens}
            onChange={(e) => setParam('maxTokens', Number(e.target.value) || 4096)}
          />
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={params.webSearch !== false}
            onChange={(e) => setParam('webSearch', e.target.checked)}
          />
          <span>{t('webSearchOption')}</span>
        </label>
        <span className="field__hint">{t('webSearchHint')}</span>

        <label className="field">
          <span className="field__label">{t('micDevice')}</span>
          <div className="settings-data-row">
            <select
              className="field__input"
              value={params.micDeviceId || ''}
              onChange={(e) => setParam('micDeviceId', e.target.value)}
            >
              <option value="">{t('micDefault')}</option>
              {mics.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || 'Microphone ' + d.deviceId.slice(0, 6)}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn--ghost btn--sm" onClick={grantMic}>
              {t('micRefresh')}
            </button>
          </div>
          <span className="field__hint">{t('micHint')}</span>
        </label>
        </>
        )}

        {tab === 'data' && (
        <>
        {/* ---- API keys ---- */}
        <div className="settings-section-label">{t('keysSection')}</div>
        <p className="modal__hint">{t('settingsHint')}</p>

        <label className="field">
          <span className="field__label">{t('anthropicKey')}</span>
          <input
            type="password"
            className="field__input"
            placeholder={t('anthropicPlaceholder')}
            value={loading ? '' : anthropicKey}
            onChange={(e) => setAnthropicKey(e.target.value)}
            autoComplete="off"
          />
        </label>

        <label className="field">
          <span className="field__label">{t('trustmrrKey')}</span>
          <input
            type="password"
            className="field__input"
            placeholder={t('trustmrrPlaceholder')}
            value={loading ? '' : trustmrrKey}
            onChange={(e) => setTrustmrrKey(e.target.value)}
            autoComplete="off"
          />
        </label>

        {/* ---- Data ---- */}
        <div className="settings-section-label">{t('dataSection')}</div>
        <div className="settings-data-row">
          <button className="btn btn--ghost" onClick={handleExport}>
            ⬇ {t('exportData')}
          </button>
          <button className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
            ⬆ {t('importData')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>
        <span className="field__hint">{t('exportHint')}</span>
        </>
        )}

        <div className="modal__actions">
          <span className="modal__status">{status}</span>
          <button className="btn btn--ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button className="btn btn--primary" onClick={save}>
            {t('saveKeys')}
          </button>
        </div>
      </div>
    </div>
  )
}
