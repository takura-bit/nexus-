import React, { useState, useEffect, useCallback, useMemo } from 'react'
import Sidebar from './components/Sidebar.jsx'
import ChatArea from './components/ChatArea.jsx'
import AgentInfoPanel from './components/AgentInfoPanel.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import AddAgentModal from './components/AddAgentModal.jsx'
import CommandPalette from './components/CommandPalette.jsx'
import AgentsGuideModal from './components/AgentsGuideModal.jsx'
import OnboardingModal from './components/OnboardingModal.jsx'
import GlobalSearchModal from './components/GlobalSearchModal.jsx'
import BookmarksModal from './components/BookmarksModal.jsx'
import RoundTableModal from './components/RoundTableModal.jsx'
import HelpModal from './components/HelpModal.jsx'
import ShortcutsModal from './components/ShortcutsModal.jsx'
import TeamsModal from './components/TeamsModal.jsx'
import CostModal from './components/CostModal.jsx'
import { useI18n } from './lib/i18n.jsx'
import {
  loadAgents,
  saveAgents,
  loadConversations,
  saveConversations,
  newConversation,
  loadModelParams,
  saveModelParams,
  loadTheme,
  saveTheme,
  loadAccent,
  saveAccent,
  loadBgFx,
  saveBgFx,
  loadTeams,
  saveTeams,
  exportData
} from './lib/storage.js'

const INFO_OPEN_KEY = 'nexus.infoOpen'
const SIDEBAR_OPEN_KEY = 'nexus.sidebarOpen'

function readBool(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v === null ? fallback : v !== 'false'
  } catch {
    return fallback
  }
}

function readNum(key, fallback) {
  try {
    const v = Number(localStorage.getItem(key))
    return Number.isFinite(v) && v > 0 ? v : fallback
  } catch {
    return fallback
  }
}

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

function deriveTitle(messages) {
  const firstUser = messages.find((m) => m.role === 'user')
  if (!firstUser) return ''
  const text = (firstUser.content || '').replace(/\s+/g, ' ').trim()
  return text.length > 42 ? text.slice(0, 42) + '…' : text
}

export default function App() {
  const { t } = useI18n()
  const [agents, setAgents] = useState(loadAgents)
  const [activeAgentId, setActiveAgentId] = useState('atlas')
  const [conversations, setConversations] = useState(loadConversations)
  const [activeConvId, setActiveConvId] = useState(null)
  const [modelParams, setModelParams] = useState(loadModelParams)
  const [theme, setThemeState] = useState(loadTheme)
  const [accent, setAccentState] = useState(loadAccent)
  const [bgfx, setBgFxState] = useState(loadBgFx)
  const [showSettings, setShowSettings] = useState(false)
  const [showAddAgent, setShowAddAgent] = useState(false)
  const [showPalette, setShowPalette] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showTeams, setShowTeams] = useState(false)
  const [showCost, setShowCost] = useState(false)
  const [teams, setTeams] = useState(loadTeams)
  const [showSearch, setShowSearch] = useState(false)
  const [showBookmarks, setShowBookmarks] = useState(false)
  const [showRoundTable, setShowRoundTable] = useState(false)
  const [roundTableSeed, setRoundTableSeed] = useState('')
  const [editingAgent, setEditingAgent] = useState(null)
  const [keysReady, setKeysReady] = useState(true)
  const [onboarded, setOnboarded] = useState(() => readBool('nexus.onboarded', false))
  const [infoOpen, setInfoOpen] = useState(() => readBool(INFO_OPEN_KEY, true))
  const [sidebarOpen, setSidebarOpen] = useState(() => readBool(SIDEBAR_OPEN_KEY, true))
  const [sidebarW, setSidebarW] = useState(() => readNum('nexus.sidebarW', 280))
  const [infoW, setInfoW] = useState(() => readNum('nexus.infoW', 320))

  useEffect(() => {
    try {
      localStorage.setItem('nexus.sidebarW', String(sidebarW))
    } catch {
      /* ignore */
    }
  }, [sidebarW])

  useEffect(() => {
    try {
      localStorage.setItem('nexus.infoW', String(infoW))
    } catch {
      /* ignore */
    }
  }, [infoW])

  const startResize = (which) => (e) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = which === 'left' ? sidebarW : infoW
    const onMove = (ev) => {
      const dx = ev.clientX - startX
      if (which === 'left') setSidebarW(clamp(startW + dx, 200, 480))
      else setInfoW(clamp(startW - dx, 240, 520))
    }
    const onUp = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  useEffect(() => {
    try {
      localStorage.setItem(INFO_OPEN_KEY, String(infoOpen))
    } catch {
      /* ignore */
    }
  }, [infoOpen])

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_OPEN_KEY, String(sidebarOpen))
    } catch {
      /* ignore */
    }
  }, [sidebarOpen])

  useEffect(() => {
    window.nexus?.getKeys().then((keys) => {
      setKeysReady(Boolean(keys?.ANTHROPIC_API_KEY))
    })
  }, [])

  const setTheme = useCallback((next) => {
    setThemeState(next)
    saveTheme(next)
    document.documentElement.setAttribute('data-theme', next)
  }, [])

  const setAccent = useCallback((next) => {
    setAccentState(next)
    saveAccent(next)
    document.documentElement.setAttribute('data-accent', next)
  }, [])

  const setBgFx = useCallback((next) => {
    setBgFxState(next)
    saveBgFx(next)
    document.documentElement.setAttribute('data-bgfx', next)
  }, [])

  // Ctrl/Cmd+K toggles the command palette. Use e.code (physical key) so it
  // works regardless of keyboard layout (e.g. Russian, where K types "л").
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
        e.preventDefault()
        setShowPalette((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const activeAgent = useMemo(
    () => agents.find((a) => a.id === activeAgentId) || agents[0],
    [agents, activeAgentId]
  )

  const agentConversations = useMemo(
    () =>
      conversations
        .filter((c) => c.agentId === activeAgentId)
        .sort(
          (a, b) =>
            (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt
        ),
    [conversations, activeAgentId]
  )

  // Persist conversations whenever they change (decoupled from handlers so the
  // handlers can stay referentially stable and not trigger render loops).
  useEffect(() => {
    saveConversations(conversations)
  }, [conversations])

  // Ensure the active agent always has a selected conversation.
  useEffect(() => {
    const forAgent = conversations.filter((c) => c.agentId === activeAgentId)
    if (forAgent.some((c) => c.id === activeConvId)) return
    if (forAgent.length) {
      const latest = [...forAgent].sort((a, b) => b.updatedAt - a.updatedAt)[0]
      setActiveConvId(latest.id)
    } else {
      const conv = newConversation(activeAgentId)
      setConversations((prev) => [conv, ...prev])
      setActiveConvId(conv.id)
    }
  }, [activeAgentId, conversations, activeConvId])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId]
  )

  // ----- conversation handlers (stable identities via functional updates) -----
  const handleMessagesChange = useCallback((convId, messages) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              messages,
              updatedAt: Date.now(),
              title: c.title || deriveTitle(messages)
            }
          : c
      )
    )
  }, [])

  const handleNewChat = useCallback(() => {
    const conv = newConversation(activeAgentId)
    setConversations((prev) => [conv, ...prev])
    setActiveConvId(conv.id)
  }, [activeAgentId])

  const handleRenameConv = useCallback((convId, title) => {
    setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, title } : c)))
  }, [])

  const handleDeleteConv = useCallback(
    (convId) => {
      if (!window.confirm(t('confirmDeleteChat'))) return
      setConversations((prev) => prev.filter((c) => c.id !== convId))
      if (activeConvId === convId) setActiveConvId(null) // effect re-selects/creates
    },
    [activeConvId, t]
  )

  const handleBulkDeleteConv = useCallback(
    (ids) => {
      if (!ids.length) return
      if (!window.confirm(t('confirmDeleteChats', { n: ids.length }))) return
      const set = new Set(ids)
      setConversations((prev) => prev.filter((c) => !set.has(c.id)))
      if (set.has(activeConvId)) setActiveConvId(null)
    },
    [activeConvId, t]
  )

  const handleSetConvModel = useCallback((convId, model) => {
    setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, model } : c)))
  }, [])

  const handleTogglePin = useCallback((convId) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, pinned: !c.pinned } : c))
    )
  }, [])

  const handleSetFolder = useCallback((convId, folder) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, folder: folder || undefined } : c))
    )
  }, [])

  const handleJump = useCallback((agentId, convId) => {
    setActiveAgentId(agentId)
    setActiveConvId(convId)
  }, [])

  // Move the current conversation to another agent (handoff).
  const handleHandoff = useCallback((convId, newAgentId) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, agentId: newAgentId } : c))
    )
    setActiveAgentId(newAgentId)
  }, [])

  // Remember the chosen answer format per conversation.
  const handleSetConvFormat = useCallback((convId, format) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, format } : c))
    )
  }, [])

  // Create a new chat seeded with a question + answer (used by Round Table).
  const handleSendToChat = useCallback((agentId, question, answer) => {
    const conv = newConversation(agentId)
    conv.messages = [
      { role: 'user', content: question },
      { role: 'assistant', content: answer }
    ]
    setConversations((prev) => [conv, ...prev])
    setActiveAgentId(agentId)
    setActiveConvId(conv.id)
  }, [])

  // Fork: create a new chat with a copy of messages up to a point.
  const handleFork = useCallback((agentId, messages) => {
    const conv = newConversation(agentId)
    conv.messages = messages
    setConversations((prev) => [conv, ...prev])
    setActiveAgentId(agentId)
    setActiveConvId(conv.id)
  }, [])

  // Power-user shortcuts: Ctrl+N new chat, Ctrl+1..9 switch agent.
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      if (e.code === 'KeyN') {
        e.preventDefault()
        handleNewChat()
      } else if (/^Digit[1-9]$/.test(e.code)) {
        const idx = Number(e.code.slice(5)) - 1
        if (agents[idx]) {
          e.preventDefault()
          setActiveAgentId(agents[idx].id)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [agents, handleNewChat])

  const handleReorderAgents = useCallback((fromId, toId) => {
    setAgents((prev) => {
      const from = prev.findIndex((a) => a.id === fromId)
      const to = prev.findIndex((a) => a.id === toId)
      if (from === -1 || to === -1 || from === to) return prev
      const arr = [...prev]
      const [moved] = arr.splice(from, 1)
      arr.splice(to, 0, moved)
      saveAgents(arr)
      return arr
    })
  }, [])

  // ----- agent handlers -----
  const persistAgents = useCallback((next) => {
    setAgents(next)
    saveAgents(next)
  }, [])

  // Append a message to the active agent's pinned memory.
  const handleRememberToMemory = useCallback(
    (text) => {
      persistAgents(
        agents.map((a) =>
          a.id === activeAgentId
            ? { ...a, memory: ((a.memory ? a.memory + '\n' : '') + '- ' + text).slice(0, 4000) }
            : a
        )
      )
    },
    [agents, activeAgentId, persistAgents]
  )

  const handleAddAgent = useCallback(
    (agent) => {
      persistAgents([...agents, agent])
      setActiveAgentId(agent.id)
      setShowAddAgent(false)
    },
    [agents, persistAgents]
  )

  const handleUpdateAgent = useCallback(
    (updated) => {
      persistAgents(agents.map((a) => (a.id === updated.id ? { ...a, ...updated } : a)))
      setEditingAgent(null)
    },
    [agents, persistAgents]
  )

  const handleDeleteAgent = useCallback(
    (id) => {
      const target = agents.find((a) => a.id === id)
      if (!target || target.builtin) return
      if (!window.confirm(t('confirmDeleteAgent', { name: target.name }))) return
      persistAgents(agents.filter((a) => a.id !== id))
      setConversations((prev) => prev.filter((c) => c.agentId !== id))
      if (activeAgentId === id) setActiveAgentId(agents[0]?.id || 'atlas')
    },
    [agents, activeAgentId, persistAgents, t]
  )

  const handleSaveModelParams = useCallback((params) => {
    setModelParams(params)
    saveModelParams(params)
  }, [])

  const handleExportBackup = useCallback(() => {
    const data = exportData()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nexus-backup-${(data.exportedAt || '').slice(0, 10) || 'export'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [])

  const handleSaveTeams = useCallback((next) => {
    setTeams(next)
    saveTeams(next)
  }, [])

  const handleImported = useCallback(() => {
    setAgents(loadAgents())
    setConversations(loadConversations())
    setModelParams(loadModelParams())
    setTeams(loadTeams())
    setActiveConvId(null)
  }, [])

  const leftCol = sidebarOpen ? `${sidebarW}px` : '76px'
  const gridTemplateColumns = infoOpen
    ? `${leftCol} 1fr ${infoW}px`
    : `${leftCol} 1fr`

  return (
    <div
      className={
        'app' +
        (infoOpen ? '' : ' app--info-collapsed') +
        (sidebarOpen ? '' : ' app--sidebar-collapsed')
      }
      style={{ gridTemplateColumns }}
    >
      <div className="app__glow app__glow--one" />
      <div className="app__glow app__glow--two" />

      {sidebarOpen && (
        <div
          className="resizer resizer--left"
          style={{ left: `${sidebarW}px` }}
          onMouseDown={startResize('left')}
        />
      )}
      {infoOpen && (
        <div
          className="resizer resizer--right"
          style={{ right: `${infoW}px` }}
          onMouseDown={startResize('right')}
        />
      )}

      <Sidebar
        agents={agents}
        activeAgentId={activeAgent?.id}
        onSelect={setActiveAgentId}
        onAddAgent={() => setShowAddAgent(true)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenPalette={() => setShowPalette(true)}
        onOpenGuide={() => setShowGuide(true)}
        onOpenSearch={() => setShowSearch(true)}
        onOpenHelp={() => setShowHelp(true)}
        onOpenShortcuts={() => setShowShortcuts(true)}
        onOpenTeams={() => setShowTeams(true)}
        onOpenCost={() => setShowCost(true)}
        onReorder={handleReorderAgents}
        keysReady={keysReady}
        collapsed={!sidebarOpen}
        onToggleCollapse={() => setSidebarOpen((v) => !v)}
      />

      {activeConversation && (
        <ChatArea
          key={activeConversation.id}
          agent={activeAgent}
          agents={agents}
          conversation={activeConversation}
          conversations={agentConversations}
          activeConvId={activeConvId}
          modelParams={modelParams}
          onMessagesChange={handleMessagesChange}
          onNewChat={handleNewChat}
          onSelectConv={setActiveConvId}
          onRenameConv={handleRenameConv}
          onDeleteConv={handleDeleteConv}
          onSetConvModel={handleSetConvModel}
          onTogglePin={handleTogglePin}
          onSetFolder={handleSetFolder}
          onBulkDelete={handleBulkDeleteConv}
          onHandoff={handleHandoff}
          onSetConvFormat={handleSetConvFormat}
          onOpenTeams={() => setShowTeams(true)}
          onRemember={handleRememberToMemory}
          onFork={handleFork}
          onOpenRoundTable={(seed) => {
            setRoundTableSeed(seed || '')
            setShowRoundTable(true)
          }}
          onOpenSettings={() => setShowSettings(true)}
          keysReady={keysReady}
        />
      )}

      {infoOpen ? (
        <AgentInfoPanel
          agent={activeAgent}
          model={modelParams.model}
          onDeleteAgent={handleDeleteAgent}
          onEditAgent={() => setEditingAgent(activeAgent)}
          onCollapse={() => setInfoOpen(false)}
        />
      ) : (
        <button
          className="info-reopen"
          onClick={() => setInfoOpen(true)}
          title={t('expandPanel')}
          aria-label={t('expandPanel')}
        >
          ‹
        </button>
      )}

      {showSettings && (
        <SettingsModal
          modelParams={modelParams}
          onSaveModelParams={handleSaveModelParams}
          onImported={handleImported}
          theme={theme}
          onSetTheme={setTheme}
          accent={accent}
          onSetAccent={setAccent}
          bgfx={bgfx}
          onSetBgFx={setBgFx}
          onClose={() => setShowSettings(false)}
          onSaved={(keys) => setKeysReady(Boolean(keys?.ANTHROPIC_API_KEY))}
        />
      )}

      {showAddAgent && (
        <AddAgentModal onClose={() => setShowAddAgent(false)} onCreate={handleAddAgent} />
      )}

      {editingAgent && (
        <AddAgentModal
          agent={editingAgent}
          onClose={() => setEditingAgent(null)}
          onCreate={handleAddAgent}
          onSave={handleUpdateAgent}
        />
      )}

      {showPalette && (
        <CommandPalette
          t={t}
          agents={agents.map((a) => ({
            ...a,
            run: () => setActiveAgentId(a.id)
          }))}
          commands={[
            {
              key: 'cmd:bookmarks',
              icon: '★',
              label: t('bookmarks'),
              run: () => setShowBookmarks(true)
            },
            {
              key: 'cmd:guide',
              icon: '📖',
              label: t('agentsGuide'),
              run: () => setShowGuide(true)
            },
            {
              key: 'cmd:websearch',
              icon: '🌐',
              label: t('toggleWebSearch'),
              run: () =>
                handleSaveModelParams({
                  ...modelParams,
                  webSearch: modelParams.webSearch === false
                })
            },
            {
              key: 'cmd:export',
              icon: '⬇',
              label: t('exportData'),
              run: handleExportBackup
            }
          ]}
          onClose={() => setShowPalette(false)}
        />
      )}

      {showGuide && (
        <AgentsGuideModal
          agents={agents}
          activeAgentId={activeAgent?.id}
          onSelect={setActiveAgentId}
          onClose={() => setShowGuide(false)}
          t={t}
        />
      )}

      {showSearch && (
        <GlobalSearchModal
          conversations={conversations}
          agents={agents}
          onJump={handleJump}
          onClose={() => setShowSearch(false)}
          t={t}
        />
      )}

      {showBookmarks && (
        <BookmarksModal
          conversations={conversations}
          agents={agents}
          onJump={handleJump}
          onClose={() => setShowBookmarks(false)}
          t={t}
        />
      )}

      {showRoundTable && (
        <RoundTableModal
          agents={agents}
          modelParams={modelParams}
          initialQuestion={roundTableSeed}
          onSendToChat={handleSendToChat}
          onClose={() => setShowRoundTable(false)}
        />
      )}

      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}

      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}

      {showTeams && (
        <TeamsModal
          teams={teams}
          agents={agents}
          modelParams={modelParams}
          onSave={handleSaveTeams}
          onClose={() => setShowTeams(false)}
        />
      )}

      {showCost && (
        <CostModal
          agents={agents}
          modelParams={modelParams}
          onSaveModelParams={handleSaveModelParams}
          onClose={() => setShowCost(false)}
        />
      )}

      {!keysReady && !onboarded && (
        <OnboardingModal
          onDone={(keys) => {
            setKeysReady(Boolean(keys?.ANTHROPIC_API_KEY))
            setOnboarded(true)
            try {
              localStorage.setItem('nexus.onboarded', 'true')
            } catch {
              /* ignore */
            }
          }}
          onSkip={() => {
            setOnboarded(true)
            try {
              localStorage.setItem('nexus.onboarded', 'true')
            } catch {
              /* ignore */
            }
          }}
        />
      )}
    </div>
  )
}
