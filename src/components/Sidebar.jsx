import React, { useRef } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { localizeAgent } from '../lib/agentDisplay.js'
import Icon from './Icon.jsx'

function Avatar({ agent }) {
  const initials = agent.name.slice(0, 2).toUpperCase()
  return (
    <div
      className="avatar"
      style={{
        background: agent.avatar
          ? `center/cover no-repeat url(${agent.avatar})`
          : `linear-gradient(135deg, ${agent.color}, ${agent.color}99)`,
        boxShadow: `0 0 18px ${agent.color}55`
      }}
    >
      {!agent.avatar && initials}
    </div>
  )
}

export default function Sidebar({
  agents,
  activeAgentId,
  onSelect,
  onAddAgent,
  onOpenSettings,
  onOpenPalette,
  onOpenGuide,
  onOpenSearch,
  onOpenHelp,
  onOpenShortcuts,
  onOpenTeams,
  onOpenCost,
  onReorder,
  keysReady,
  collapsed,
  onToggleCollapse
}) {
  const { t } = useI18n()
  const dragId = useRef(null)
  return (
    <aside className={'sidebar glass' + (collapsed ? ' sidebar--collapsed' : '')}>
      <div className="sidebar__brand">
        <div className="sidebar__logo">◈</div>
        {!collapsed && (
          <div className="sidebar__brand-text">
            <div className="sidebar__title">NEXUS</div>
            <div className="sidebar__subtitle">{t('appSubtitle')}</div>
          </div>
        )}
        <button
          className="sidebar__collapse"
          onClick={onToggleCollapse}
          title={collapsed ? t('expandSidebar') : t('collapseSidebar')}
          aria-label={collapsed ? t('expandSidebar') : t('collapseSidebar')}
        >
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      <button
        className="sidebar__nav"
        onClick={onOpenPalette}
        title={collapsed ? `${t('navigate')} (Ctrl+K)` : undefined}
      >
        <span className="sidebar__nav-icon"><Icon name="search" /></span>
        {!collapsed && (
          <>
            <span className="sidebar__nav-label">{t('navigate')}</span>
            <span className="sidebar__nav-kbd">Ctrl K</span>
          </>
        )}
      </button>

      <button
        className="sidebar__nav"
        onClick={onOpenGuide}
        title={collapsed ? t('agentsGuide') : undefined}
      >
        <span className="sidebar__nav-icon"><Icon name="info" /></span>
        {!collapsed && <span className="sidebar__nav-label">{t('agentsGuide')}</span>}
      </button>

      <button
        className="sidebar__nav"
        onClick={onOpenHelp}
        title={collapsed ? t('help') : undefined}
      >
        <span className="sidebar__nav-icon"><Icon name="book" /></span>
        {!collapsed && <span className="sidebar__nav-label">{t('help')}</span>}
      </button>

      <button
        className="sidebar__nav"
        onClick={onOpenShortcuts}
        title={collapsed ? t('shortcuts') : undefined}
      >
        <span className="sidebar__nav-icon"><Icon name="keyboard" /></span>
        {!collapsed && <span className="sidebar__nav-label">{t('shortcuts')}</span>}
      </button>

      <button
        className="sidebar__nav"
        onClick={onOpenTeams}
        title={collapsed ? t('teams') : undefined}
      >
        <span className="sidebar__nav-icon"><Icon name="users" /></span>
        {!collapsed && <span className="sidebar__nav-label">{t('teams')}</span>}
      </button>

      <button
        className="sidebar__nav"
        onClick={onOpenCost}
        title={collapsed ? t('cost') : undefined}
      >
        <span className="sidebar__nav-icon"><Icon name="chart" /></span>
        {!collapsed && <span className="sidebar__nav-label">{t('cost')}</span>}
      </button>

      <button
        className="sidebar__search"
        onClick={onOpenSearch}
        title={collapsed ? t('globalSearch') : undefined}
      >
        <span className="sidebar__nav-icon"><Icon name="search" /></span>
        {!collapsed && (
          <span className="sidebar__search-placeholder">{t('globalSearch')}</span>
        )}
      </button>

      {!collapsed && <div className="sidebar__section-label">{t('agents')}</div>}

      <nav className="sidebar__agents">
        {agents.map((raw) => {
          const agent = localizeAgent(raw, t)
          return (
          <button
            key={agent.id}
            className={
              'agent-item' + (agent.id === activeAgentId ? ' agent-item--active' : '')
            }
            onClick={() => onSelect(agent.id)}
            title={collapsed ? `${agent.name} — ${agent.title}` : undefined}
            draggable
            onDragStart={() => {
              dragId.current = agent.id
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              if (dragId.current && dragId.current !== agent.id) {
                onReorder?.(dragId.current, agent.id)
              }
              dragId.current = null
            }}
          >
            <Avatar agent={agent} />
            {!collapsed && (
              <div className="agent-item__meta">
                <span className="agent-item__name">{agent.name}</span>
                <span className="agent-item__title">{agent.title}</span>
              </div>
            )}
            {!collapsed && agent.id === activeAgentId && (
              <span className="agent-item__pulse" />
            )}
          </button>
          )
        })}
      </nav>

      <button
        className="sidebar__add"
        onClick={onAddAgent}
        title={collapsed ? t('newAgent') : undefined}
      >
        <span className="sidebar__add-icon">+</span>
        {!collapsed && <span> {t('newAgent')}</span>}
      </button>

      <div className="sidebar__footer">
        {!collapsed && !keysReady && (
          <div className="sidebar__warning" onClick={onOpenSettings}>
            {t('apiKeyNotSet')}
          </div>
        )}
        <button
          className="sidebar__settings"
          onClick={onOpenSettings}
          title={collapsed ? t('settings') : undefined}
        >
          <Icon name="settings" size={16} />
          {!collapsed && <span> {t('settings')}</span>}
        </button>
      </div>
    </aside>
  )
}
