import React, { useState, useRef } from 'react'
import { AVATAR_COLORS } from '../agents/defaultAgents.js'
import { MODELS } from '../lib/models.js'
import { useI18n } from '../lib/i18n.jsx'

const MAX_AVATAR_BYTES = 600 * 1024 // keep localStorage small

export default function AddAgentModal({ agent, onClose, onCreate, onSave }) {
  const { t } = useI18n()
  const isEdit = Boolean(agent)
  const [name, setName] = useState(agent?.name || '')
  const [title, setTitle] = useState(agent?.title || '')
  const [color, setColor] = useState(agent?.color || AVATAR_COLORS[2])
  const [systemPrompt, setSystemPrompt] = useState(agent?.systemPrompt || '')
  const [useTools, setUseTools] = useState(Boolean(agent?.useTools))
  const [memory, setMemory] = useState(agent?.memory || '')
  const [preferredModel, setPreferredModel] = useState(agent?.preferredModel || '')
  const [knowledge, setKnowledge] = useState(agent?.knowledge || [])
  const [customTools, setCustomTools] = useState(agent?.customTools || [])
  const [mcpServers, setMcpServers] = useState(agent?.mcpServers || [])
  const [avatar, setAvatar] = useState(agent?.avatar || '')
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const kbRef = useRef(null)

  const pickKnowledge = (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    for (const file of files) {
      if (file.size > 800 * 1024) {
        setError(t('errKbBig'))
        continue
      }
      const reader = new FileReader()
      reader.onload = () =>
        setKnowledge((prev) => [
          ...prev,
          { id: `k_${Date.now()}_${Math.round(file.size)}`, name: file.name, text: reader.result }
        ])
      reader.readAsText(file)
    }
  }

  const addCustomTool = () =>
    setCustomTools((prev) => [
      ...prev,
      { id: `t_${Date.now()}`, name: '', description: '', url: '', method: 'GET' }
    ])
  const updateCustomTool = (id, field, value) =>
    setCustomTools((prev) => prev.map((tl) => (tl.id === id ? { ...tl, [field]: value } : tl)))
  const removeCustomTool = (id) =>
    setCustomTools((prev) => prev.filter((tl) => tl.id !== id))
  const setToolHeaders = (id, text) => {
    const headers = text
      .split('\n')
      .map((l) => {
        const i = l.indexOf(':')
        return i > 0 ? { key: l.slice(0, i).trim(), value: l.slice(i + 1).trim() } : null
      })
      .filter(Boolean)
    updateCustomTool(id, 'headers', headers)
  }

  const addMcp = () =>
    setMcpServers((prev) => [...prev, { id: `mcp_${Date.now()}`, name: '', url: '', token: '' }])
  const updateMcp = (id, field, value) =>
    setMcpServers((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)))
  const removeMcp = (id) => setMcpServers((prev) => prev.filter((s) => s.id !== id))

  const pickAvatar = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > MAX_AVATAR_BYTES) return setError(t('errAvatarBig'))
    const reader = new FileReader()
    reader.onload = () => setAvatar(reader.result)
    reader.readAsDataURL(file)
  }

  const submit = () => {
    if (!name.trim()) return setError(t('errNoName'))
    if (!systemPrompt.trim()) return setError(t('errNoPrompt'))

    if (isEdit) {
      onSave({
        ...agent,
        name: name.trim(),
        title: title.trim() || agent.title || t('customAgentTitle'),
        color,
        avatar,
        useTools,
        preferredModel: preferredModel || undefined,
        memory: memory.trim(),
        knowledge,
        customTools: customTools.filter((tl) => tl.name.trim() && tl.url.trim()),
        mcpServers: mcpServers.filter((s) => s.url.trim()),
        tagline: agent.builtin ? agent.tagline : title.trim() || t('customAgentTagline'),
        capabilities:
          agent.builtin && agent.capabilities?.length
            ? agent.capabilities
            : useTools
            ? [t('capTrustmrr')]
            : [],
        systemPrompt: systemPrompt.trim()
      })
      return
    }

    onCreate({
      id: `custom_${Date.now()}`,
      name: name.trim(),
      title: title.trim() || t('customAgentTitle'),
      color,
      avatar,
      builtin: false,
      useTools,
      preferredModel: preferredModel || undefined,
      memory: memory.trim(),
      knowledge,
      customTools: customTools.filter((tl) => tl.name.trim() && tl.url.trim()),
      mcpServers: mcpServers.filter((s) => s.url.trim()),
      tagline: title.trim() || t('customAgentTagline'),
      capabilities: useTools ? [t('capTrustmrr')] : [],
      systemPrompt: systemPrompt.trim()
    })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>{isEdit ? t('editAgentTitle') : t('newAgentTitle')}</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="addagent__preview">
          <div
            className="addagent__avatar"
            style={{
              background: avatar
                ? `center/cover no-repeat url(${avatar})`
                : `linear-gradient(135deg, ${color}, ${color}99)`,
              boxShadow: `0 0 24px ${color}66`
            }}
          >
            {!avatar && (name || 'AI').slice(0, 2).toUpperCase()}
          </div>
          <div className="addagent__avatar-actions">
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => fileRef.current?.click()}
            >
              {t('uploadAvatar')}
            </button>
            {avatar && (
              <button className="btn btn--ghost btn--sm" onClick={() => setAvatar('')}>
                {t('removeAvatar')}
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={pickAvatar}
            />
          </div>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field__label">{t('fieldName')}</span>
            <input
              className="field__input"
              placeholder={t('namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field__label">{t('fieldTitle')}</span>
            <input
              className="field__input"
              placeholder={t('titlePlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
        </div>

        <div className="field">
          <span className="field__label">{t('avatarColor')}</span>
          <div className="color-grid">
            {AVATAR_COLORS.map((c) => (
              <button
                key={c}
                className={'color-swatch' + (c === color ? ' color-swatch--active' : '')}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <label className="field">
          <span className="field__label">{t('fieldSystemPrompt')}</span>
          <textarea
            className="field__input field__textarea"
            placeholder={t('promptPlaceholder')}
            rows={5}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field__label">{t('fieldMemory')}</span>
          <textarea
            className="field__input field__textarea"
            placeholder={t('memoryPlaceholder')}
            rows={3}
            value={memory}
            onChange={(e) => setMemory(e.target.value)}
          />
          <span className="field__hint">{t('memoryHint')}</span>
        </label>

        <div className="field">
          <span className="field__label">{t('fieldKnowledge')}</span>
          <div className="kb-list">
            {knowledge.map((k) => (
              <span className="attach-chip" key={k.id} title={k.name}>
                <span className="attach-chip__icon">📚</span>
                <span className="attach-chip__name">{k.name}</span>
                <button
                  className="attach-chip__remove"
                  onClick={() => setKnowledge((p) => p.filter((x) => x.id !== k.id))}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
          <button className="btn btn--ghost btn--sm" onClick={() => kbRef.current?.click()}>
            ＋ {t('addKnowledge')}
          </button>
          <input
            ref={kbRef}
            type="file"
            multiple
            accept="text/*,.md,.csv,.json,.txt"
            style={{ display: 'none' }}
            onChange={pickKnowledge}
          />
          <span className="field__hint">{t('knowledgeHint')}</span>
          {knowledge.reduce((s, k) => s + (k.text ? k.text.length : 0), 0) > 40000 && (
            <span className="field__hint field__hint--warn">⚠ {t('knowledgeTooBig')}</span>
          )}
        </div>

        <div className="field">
          <span className="field__label">{t('fieldCustomTools')}</span>
          {customTools.map((tl) => (
            <div className="custom-tool" key={tl.id}>
              <input
                className="field__input"
                placeholder={t('toolName')}
                value={tl.name}
                onChange={(e) => updateCustomTool(tl.id, 'name', e.target.value)}
              />
              <input
                className="field__input"
                placeholder={t('toolDesc')}
                value={tl.description}
                onChange={(e) => updateCustomTool(tl.id, 'description', e.target.value)}
              />
              <div className="custom-tool__row">
                <input
                  className="field__input"
                  placeholder="https://api.example.com/search?q={query}"
                  value={tl.url}
                  onChange={(e) => updateCustomTool(tl.id, 'url', e.target.value)}
                />
                <select
                  className="field__input custom-tool__method"
                  value={tl.method}
                  onChange={(e) => updateCustomTool(tl.id, 'method', e.target.value)}
                >
                  <option>GET</option>
                  <option>POST</option>
                </select>
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => removeCustomTool(tl.id)}
                >
                  ✕
                </button>
              </div>
              <textarea
                className="field__input field__textarea"
                rows={2}
                placeholder={t('toolHeaders')}
                value={(tl.headers || []).map((h) => `${h.key}: ${h.value}`).join('\n')}
                onChange={(e) => setToolHeaders(tl.id, e.target.value)}
              />
              <textarea
                className="field__input field__textarea"
                rows={2}
                placeholder={t('toolBody')}
                value={tl.bodyTemplate || ''}
                onChange={(e) => updateCustomTool(tl.id, 'bodyTemplate', e.target.value)}
              />
            </div>
          ))}
          <button className="btn btn--ghost btn--sm" onClick={addCustomTool}>
            ＋ {t('addTool')}
          </button>
          <span className="field__hint">{t('customToolsHint')}</span>
        </div>

        <div className="field">
          <span className="field__label">{t('fieldMcp')}</span>
          {mcpServers.map((s) => (
            <div className="custom-tool" key={s.id}>
              <div className="custom-tool__row">
                <input
                  className="field__input"
                  placeholder={t('mcpName')}
                  value={s.name}
                  onChange={(e) => updateMcp(s.id, 'name', e.target.value)}
                />
                <button className="btn btn--ghost btn--sm" onClick={() => removeMcp(s.id)}>
                  ✕
                </button>
              </div>
              <input
                className="field__input"
                placeholder="https://mcp.example.com/sse"
                value={s.url}
                onChange={(e) => updateMcp(s.id, 'url', e.target.value)}
              />
              <input
                className="field__input"
                placeholder={t('mcpToken')}
                value={s.token}
                onChange={(e) => updateMcp(s.id, 'token', e.target.value)}
              />
            </div>
          ))}
          <button className="btn btn--ghost btn--sm" onClick={addMcp}>
            ＋ {t('addMcp')}
          </button>
          <span className="field__hint">{t('mcpHint')}</span>
        </div>

        <label className="field">
          <span className="field__label">{t('preferredModel')}</span>
          <select
            className="field__input"
            value={preferredModel}
            onChange={(e) => setPreferredModel(e.target.value)}
          >
            <option value="">{t('preferredModelDefault')}</option>
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <span className="field__hint">{t('preferredModelHint')}</span>
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={useTools}
            onChange={(e) => setUseTools(e.target.checked)}
          />
          <span>{t('enableTools')}</span>
        </label>

        {error && <div className="modal__error">{error}</div>}

        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button className="btn btn--primary" onClick={submit}>
            {isEdit ? t('saveAgent') : t('createAgent')}
          </button>
        </div>
      </div>
    </div>
  )
}
