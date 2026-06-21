import React from 'react'
import { localizeAgent } from '../lib/agentDisplay.js'

// Read-only overview explaining what each agent is for. Clicking a card
// switches to that agent.
export default function AgentsGuideModal({ agents, activeAgentId, onSelect, onClose, t }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass guide" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>{t('agentsGuideTitle')}</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        <p className="modal__hint">{t('agentsGuideHint')}</p>

        <div className="guide__list">
          {agents.map((raw) => {
            const agent = localizeAgent(raw, t)
            return (
            <button
              key={agent.id}
              className={
                'guide__card' + (agent.id === activeAgentId ? ' guide__card--active' : '')
              }
              onClick={() => {
                onSelect(agent.id)
                onClose()
              }}
            >
              <div
                className="guide__avatar"
                style={{
                  background: agent.avatar
                    ? `center/cover no-repeat url(${agent.avatar})`
                    : `linear-gradient(135deg, ${agent.color}, ${agent.color}99)`,
                  boxShadow: `0 0 16px ${agent.color}55`
                }}
              >
                {!agent.avatar && agent.name.slice(0, 2).toUpperCase()}
              </div>

              <div className="guide__body">
                <div className="guide__top">
                  <span className="guide__name">{agent.name}</span>
                  <span className="guide__title">{agent.title}</span>
                  <span
                    className={
                      'guide__badge' +
                      (agent.useTools ? ' guide__badge--on' : ' guide__badge--off')
                    }
                  >
                    {agent.useTools ? t('toolsOnBadge') : t('toolsOffBadge')}
                  </span>
                </div>

                {agent.tagline && <div className="guide__tagline">{agent.tagline}</div>}

                {Array.isArray(agent.capabilities) && agent.capabilities.length > 0 && (
                  <div className="guide__caps">
                    {agent.capabilities.map((c) => (
                      <span key={c} className="guide__cap">
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
