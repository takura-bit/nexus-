import React, { useState, useRef, useEffect } from 'react'
import { MODELS, modelShort } from '../lib/models.js'

function fmtTokens(n) {
  return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n)
}
function fmtCost(c) {
  return '$' + (c < 1 ? c.toFixed(4) : c.toFixed(2))
}

// Generic small dropdown that closes on outside click.
function Picker({ label, value, options, onChange, t }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const current = options.find((o) => o.value === value)

  return (
    <div className="picker" ref={ref}>
      <button className="picker__btn" onClick={() => setOpen((v) => !v)}>
        <span className="picker__label">{label}</span>
        <span className="picker__value">{current ? current.label : value}</span>
        <span className="picker__caret">▾</span>
      </button>
      {open && (
        <div className="picker__menu">
          {options.map((o) => (
            <button
              key={o.value}
              className={'picker__opt' + (o.value === value ? ' picker__opt--active' : '')}
              onClick={() => {
                onChange(o.value)
                setOpen(false)
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ComposerBar({
  model,
  onModelChange,
  format,
  onFormatChange,
  usage,
  contextTokens = 0,
  canCompress,
  compressing,
  onCompress,
  t
}) {
  const modelOptions = MODELS.map((m) => ({ value: m.id, label: m.short }))
  const formatOptions = [
    { value: 'auto', label: t('formatAuto') },
    { value: 'table', label: t('formatTable') },
    { value: 'article', label: t('formatArticle') },
    { value: 'list', label: t('formatList') },
    { value: 'steps', label: t('formatSteps') },
    { value: 'concise', label: t('formatConcise') }
  ]

  return (
    <div className="composer-bar">
      <Picker
        label={t('modelLabel')}
        value={model}
        options={modelOptions}
        onChange={onModelChange}
        t={t}
      />
      <Picker
        label={t('formatLabel')}
        value={format}
        options={formatOptions}
        onChange={onFormatChange}
        t={t}
      />
      <span className="composer-bar__spacer" />
      {contextTokens > 1500 && (
        <span
          className={'ctx-chip' + (contextTokens > 12000 ? ' ctx-chip--warn' : '')}
          title={t('contextTooltip')}
        >
          {t('contextLabel')}: {fmtTokens(contextTokens)}
        </span>
      )}
      {canCompress && (
        <button
          className="ctx-compress"
          onClick={onCompress}
          disabled={compressing}
          title={t('compressHint')}
        >
          {compressing ? '…' : '🗜 ' + t('compress')}
        </button>
      )}
      {usage.costUSD > 0 && (
        <span
          className="usage-chip"
          title={t('usageTooltip', {
            in: usage.input.toLocaleString(),
            out: usage.output.toLocaleString()
          })}
        >
          ≈ {fmtCost(usage.costUSD)} · {fmtTokens(usage.input + usage.output)} tok
        </span>
      )}
    </div>
  )
}

export { modelShort }
