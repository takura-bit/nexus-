import React, { useState } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { localizeAgent } from '../lib/agentDisplay.js'

export default function AgentInfoPanel({
  agent: agentRaw,
  model,
  onDeleteAgent,
  onEditAgent,
  onCollapse
}) {
  const { t } = useI18n()
  const [promptOpen, setPromptOpen] = useState(false)
  if (!agentRaw) return null
  const agent = localizeAgent(agentRaw, t)

  return (
    <aside className="info glass">
      <button
        className="info__collapse"
        onClick={onCollapse}
        title={t('collapsePanel')}
        aria-label={t('collapsePanel')}
      >
        ›
      </button>
      <div
        className="info__hero"
        style={{
          background: `radial-gradient(circle at 50% 0%, ${agent.color}33, transparent 70%)`
        }}
      >
        <div
          className="info__avatar"
          style={{
            background: agent.avatar
              ? `center/cover no-repeat url(${agent.avatar})`
              : `linear-gradient(135deg, ${agent.color}, ${agent.color}99)`,
            boxShadow: `0 0 30px ${agent.color}66`
          }}
        >
          {!agent.avatar && agent.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="info__name">{agent.name}</div>
        <div className="info__title">{agent.title}</div>
      </div>

      <div className="info__body">
        <Section label={t('about')}>
          <p className="info__text">{agent.tagline || t('customAgentFallback')}</p>
        </Section>

        {agent.capabilities?.length > 0 && (
          <Section label={t('capabilities')}>
            <ul className="info__list">
              {agent.capabilities.map((c) => (
                <li key={c}>
                  <span className="info__dot" style={{ background: agent.color }} />
                  {c}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section label={t('tools')}>
          <div className="info__badge" data-on={agent.useTools ? 'true' : 'false'}>
            {agent.useTools ? t('toolsConnected') : t('noTools')}
          </div>
        </Section>

        <Section label={t('model')}>
          <div className="info__chip">{model || 'claude-sonnet-4-6'}</div>
        </Section>

        <Section label={t('systemPrompt')}>
          <button className="info__toggle" onClick={() => setPromptOpen((v) => !v)}>
            {promptOpen ? t('hidePrompt') : t('viewPrompt')}
          </button>
          {promptOpen && <pre className="info__prompt">{agent.systemPrompt}</pre>}
        </Section>

        <button className="info__edit" onClick={onEditAgent}>
          ✎ {t('editAgent')}
        </button>

        {!agent.builtin && (
          <button className="info__delete" onClick={() => onDeleteAgent(agent.id)}>
            {t('deleteAgent')}
          </button>
        )}
      </div>
    </aside>
  )
}

function Section({ label, children }) {
  return (
    <div className="info__section">
      <div className="info__section-label">{label}</div>
      {children}
    </div>
  )
}
