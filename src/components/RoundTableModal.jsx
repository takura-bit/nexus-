import React, { useState, useRef, useEffect, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useI18n } from '../lib/i18n.jsx'

let rtCounter = 0
const SYNTH = '__synth__'

// Asks one question to every agent at once, then lets you synthesize, re-run,
// or push any answer into a real chat.
export default function RoundTableModal({ agents, modelParams, initialQuestion, onSendToChat, onClose }) {
  const { t } = useI18n()
  const [question, setQuestion] = useState(initialQuestion || '')
  const [answers, setAnswers] = useState({})
  const [synth, setSynth] = useState('')
  const [running, setRunning] = useState(false)
  const [synthRunning, setSynthRunning] = useState(false)
  const streamMap = useRef({}) // streamId -> agentId | SYNTH
  const pendingRef = useRef(0)

  useEffect(() => {
    const offChunk = window.nexus.onChunk(({ streamId, delta }) => {
      const key = streamMap.current[streamId]
      if (!key) return
      if (key === SYNTH) setSynth((p) => p + delta)
      else setAnswers((prev) => ({ ...prev, [key]: (prev[key] || '') + delta }))
    })
    const finish = (streamId) => {
      const key = streamMap.current[streamId]
      if (!key) return
      delete streamMap.current[streamId]
      if (key === SYNTH) setSynthRunning(false)
      else {
        pendingRef.current -= 1
        if (pendingRef.current <= 0) setRunning(false)
      }
    }
    const offDone = window.nexus.onDone(({ streamId }) => finish(streamId))
    const offError = window.nexus.onError(({ streamId, message }) => {
      const key = streamMap.current[streamId]
      if (key && key !== SYNTH) {
        setAnswers((prev) => ({ ...prev, [key]: (prev[key] || '') + `\n\n⚠ ${message}` }))
      }
      finish(streamId)
    })
    return () => {
      offChunk()
      offDone()
      offError()
      Object.keys(streamMap.current).forEach((sid) => window.nexus.abort(sid))
      streamMap.current = {}
    }
  }, [])

  const ask = useCallback(() => {
    const q = question.trim()
    if (!q || running) return
    const fresh = {}
    streamMap.current = {}
    setSynth('')
    pendingRef.current = agents.length
    for (const agent of agents) {
      fresh[agent.id] = ''
      rtCounter += 1
      const streamId = `rt_${Date.now()}_${rtCounter}`
      streamMap.current[streamId] = agent.id
      window.nexus.sendMessage({
        streamId,
        systemPrompt: `${agent.systemPrompt}\n\n${t('responseDirective')}`,
        useTools: Boolean(agent.useTools),
        model: modelParams.model,
        temperature: modelParams.temperature,
        maxTokens: modelParams.maxTokens,
        webSearch: modelParams.webSearch !== false,
        messages: [{ role: 'user', content: q }]
      })
    }
    setAnswers(fresh)
    setRunning(true)
  }, [question, running, agents, modelParams, t])

  const synthesize = useCallback(() => {
    if (running || synthRunning) return
    const parts = agents
      .filter((a) => answers[a.id])
      .map((a) => `### ${a.name}\n${answers[a.id]}`)
      .join('\n\n')
    if (!parts) return
    setSynth('')
    setSynthRunning(true)
    rtCounter += 1
    const streamId = `rt_${Date.now()}_${rtCounter}`
    streamMap.current[streamId] = SYNTH
    window.nexus.sendMessage({
      streamId,
      systemPrompt:
        'You are a synthesizer. Several advisors answered the same question. Combine their answers into one best, balanced response; note where they agree and disagree. Be concise.\n\n' +
        t('responseDirective'),
      useTools: false,
      model: modelParams.model,
      temperature: modelParams.temperature,
      maxTokens: modelParams.maxTokens,
      webSearch: false,
      messages: [{ role: 'user', content: `Question:\n${question}\n\nAnswers:\n${parts}` }]
    })
  }, [agents, answers, question, running, synthRunning, modelParams, t])

  const hasAnswers = agents.some((a) => answers[a.id])
  const idle = !running && !synthRunning

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass roundtable" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>🪑 {t('roundTable')}</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        <p className="modal__hint">{t('roundTableHint')}</p>

        <div className="roundtable__ask">
          <textarea
            className="field__input field__textarea"
            rows={2}
            placeholder={t('roundTablePlaceholder')}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                ask()
              }
            }}
          />
          <button className="btn btn--primary" onClick={ask} disabled={!question.trim() || running}>
            {running ? '…' : t('roundTableAsk')}
          </button>
        </div>

        {hasAnswers && idle && (
          <div className="roundtable__actions">
            <button className="btn btn--primary btn--sm" onClick={synthesize}>
              🪄 {t('rtSynthesize')}
            </button>
            <button className="btn btn--ghost btn--sm" onClick={ask}>
              ↻ {t('rtAnotherRound')}
            </button>
          </div>
        )}

        {(synth || synthRunning) && (
          <div className="rt-synth">
            <div className="rt-synth__head">🪄 {t('rtSynthesis')}</div>
            <div className="rt-synth__body msg__markdown">
              {synth ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{synth}</ReactMarkdown>
              ) : (
                <span className="typing"><span /><span /><span /></span>
              )}
            </div>
            {synth && !synthRunning && agents[0] && (
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  onSendToChat(agents[0].id, question, synth)
                  onClose()
                }}
              >
                → {t('rtToChat')}
              </button>
            )}
          </div>
        )}

        <div className="roundtable__grid">
          {agents.map((agent) => (
            <div className="rt-col" key={agent.id}>
              <div className="rt-col__head">
                <span className="rt-col__dot" style={{ background: agent.color }} />
                {agent.name}
              </div>
              <div className="rt-col__body msg__markdown">
                {answers[agent.id] ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{answers[agent.id]}</ReactMarkdown>
                ) : running ? (
                  <span className="typing"><span /><span /><span /></span>
                ) : (
                  <span className="rt-col__empty">—</span>
                )}
              </div>
              {answers[agent.id] && idle && (
                <button
                  className="rt-col__send"
                  onClick={() => {
                    onSendToChat(agent.id, question, answers[agent.id])
                    onClose()
                  }}
                >
                  → {t('rtToChat')}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
