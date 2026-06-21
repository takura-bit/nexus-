import React, { useState } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { loadUsage, loadTotalUsage, resetAllUsage } from '../lib/storage.js'

function fmtCost(c) {
  return '$' + (c < 1 ? c.toFixed(4) : c.toFixed(2))
}
function fmtTokens(n) {
  return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n)
}

// Spending overview: total, per-agent breakdown, and an optional budget.
export default function CostModal({ agents, modelParams, onSaveModelParams, onClose }) {
  const { t } = useI18n()
  const [tick, setTick] = useState(0)
  const [budget, setBudget] = useState(modelParams.budgetUSD || 0)

  const total = loadTotalUsage()
  const rows = agents
    .map((a) => ({ a, u: loadUsage(a.id) }))
    .filter((r) => r.u.costUSD > 0)
    .sort((x, y) => y.u.costUSD - x.u.costUSD)

  const pct = budget > 0 ? Math.min(100, (total.costUSD / budget) * 100) : 0
  const warn = budget > 0 && total.costUSD >= budget * 0.8

  const saveBudget = (v) => {
    setBudget(v)
    onSaveModelParams({ ...modelParams, budgetUSD: v })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass cost" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>💸 {t('costTitle')}</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="cost__total">
          <span className="cost__total-label">{t('costTotal')}</span>
          <span className="cost__total-value">{fmtCost(total.costUSD)}</span>
          <span className="cost__total-tok">
            {fmtTokens(total.input + total.output)} tok
          </span>
        </div>

        <label className="field">
          <span className="field__label">{t('costBudget')}</span>
          <input
            type="number"
            min="0"
            step="1"
            className="field__input"
            value={budget}
            onChange={(e) => saveBudget(Number(e.target.value) || 0)}
          />
          <span className="field__hint">{t('costBudgetHint')}</span>
        </label>

        {budget > 0 && (
          <div className="cost__bar-wrap">
            <div className={'cost__bar' + (warn ? ' cost__bar--warn' : '')} style={{ width: pct + '%' }} />
            {warn && <div className="cost__warn">⚠ {t('costWarn')}</div>}
          </div>
        )}

        <div className="settings-section-label">{t('costByAgent')}</div>
        <div className="cost__rows">
          {rows.length === 0 && <div className="palette__empty">{t('costNone')}</div>}
          {rows.map(({ a, u }) => (
            <div className="cost-row" key={a.id}>
              <span className="cost-row__dot" style={{ background: a.color }} />
              <span className="cost-row__name">{a.name}</span>
              <span className="cost-row__tok">{fmtTokens(u.input + u.output)} tok</span>
              <span className="cost-row__cost">{fmtCost(u.costUSD)}</span>
            </div>
          ))}
        </div>

        <div className="modal__actions">
          <button
            className="btn btn--ghost"
            onClick={() => {
              if (window.confirm(t('costResetConfirm'))) {
                resetAllUsage()
                setTick((x) => x + 1)
              }
            }}
          >
            {t('costReset')}
          </button>
          <button className="btn btn--primary" onClick={onClose}>
            {t('close') || 'OK'}
          </button>
        </div>
        <span hidden>{tick}</span>
      </div>
    </div>
  )
}
