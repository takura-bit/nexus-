import React, { useState, useRef, useEffect, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useI18n } from '../lib/i18n.jsx'
import { newTeam } from '../lib/storage.js'

let teamRun = 0

function buildStepInput(team, i, question, outputs, agents, t) {
  let txt = `${t('teamUserRequest')}:\n${question}\n\n`
  if (i > 0) {
    txt += `${t('teamWorkSoFar')}:\n`
    for (let j = 0; j < i; j++) {
      const a = agents.find((x) => x.id === team.steps[j].agentId)
      const instr = team.steps[j].instruction ? ` (${team.steps[j].instruction})` : ''
      txt += `\n## ${a ? a.name : 'Agent'}${instr}\n${outputs[j] || ''}\n`
    }
    txt += '\n'
  }
  const instr = team.steps[i].instruction
  txt += instr ? `${t('teamYourTask')}: ${instr}` : t('teamContinue')
  return txt
}

export default function TeamsModal({ teams, agents, modelParams, onSave, onClose }) {
  const { t } = useI18n()
  const [mode, setMode] = useState('list') // list | edit | run
  const [draft, setDraft] = useState(null)
  const [runTeamObj, setRunTeamObj] = useState(null)
  const [question, setQuestion] = useState('')
  const [outputs, setOutputs] = useState([])
  const [runningStep, setRunningStep] = useState(-1)
  const outputsRef = useRef([])
  const stepMap = useRef({}) // streamId -> stepIndex

  // ---- pipeline streaming ----
  useEffect(() => {
    const offChunk = window.nexus.onChunk(({ streamId, delta }) => {
      const i = stepMap.current[streamId]
      if (i == null) return
      outputsRef.current[i] = (outputsRef.current[i] || '') + delta
      setOutputs([...outputsRef.current])
    })
    const advance = (streamId) => {
      const i = stepMap.current[streamId]
      if (i == null) return
      delete stepMap.current[streamId]
      const team = runTeamObj
      if (team && i + 1 < team.steps.length) startStep(team, i + 1)
      else setRunningStep(-1)
    }
    const offDone = window.nexus.onDone(({ streamId }) => advance(streamId))
    const offError = window.nexus.onError(({ streamId, message }) => {
      const i = stepMap.current[streamId]
      if (i != null) {
        outputsRef.current[i] = (outputsRef.current[i] || '') + `\n\n⚠ ${message}`
        setOutputs([...outputsRef.current])
      }
      advance(streamId)
    })
    return () => {
      offChunk()
      offDone()
      offError()
      Object.keys(stepMap.current).forEach((sid) => window.nexus.abort(sid))
      stepMap.current = {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runTeamObj])

  const startStep = useCallback(
    (team, i) => {
      const step = team.steps[i]
      const agent = agents.find((a) => a.id === step.agentId)
      if (!agent) {
        setRunningStep(-1)
        return
      }
      teamRun += 1
      const streamId = `team_${Date.now()}_${teamRun}`
      stepMap.current[streamId] = i
      setRunningStep(i)
      window.nexus.sendMessage({
        streamId,
        systemPrompt: `${agent.systemPrompt}\n\n${t('responseDirective')}`,
        useTools: Boolean(agent.useTools),
        model: modelParams.model,
        temperature: modelParams.temperature,
        maxTokens: modelParams.maxTokens,
        webSearch: modelParams.webSearch !== false,
        messages: [
          { role: 'user', content: buildStepInput(team, i, question, outputsRef.current, agents, t) }
        ]
      })
    },
    [agents, modelParams, question, t]
  )

  const run = () => {
    if (!question.trim() || runningStep !== -1) return
    outputsRef.current = runTeamObj.steps.map(() => '')
    setOutputs([...outputsRef.current])
    startStep(runTeamObj, 0)
  }

  // ---- team CRUD ----
  const persist = (next) => onSave(next)
  const createTeam = () => {
    setDraft({ ...newTeam(''), steps: [{ agentId: agents[0]?.id, instruction: '' }] })
    setMode('edit')
  }
  const editTeam = (tm) => {
    setDraft(JSON.parse(JSON.stringify(tm)))
    setMode('edit')
  }
  const saveDraft = () => {
    if (!draft.name.trim() || draft.steps.length === 0) return
    const exists = teams.some((x) => x.id === draft.id)
    persist(exists ? teams.map((x) => (x.id === draft.id ? draft : x)) : [...teams, draft])
    setMode('list')
  }
  const deleteTeam = (id) => {
    if (!window.confirm(t('confirmDeleteTeam'))) return
    persist(teams.filter((x) => x.id !== id))
  }

  // ---- step editing helpers ----
  const setStep = (i, field, val) =>
    setDraft((d) => ({
      ...d,
      steps: d.steps.map((s, j) => (j === i ? { ...s, [field]: val } : s))
    }))
  const addStep = () =>
    setDraft((d) => ({ ...d, steps: [...d.steps, { agentId: agents[0]?.id, instruction: '' }] }))
  const removeStep = (i) => setDraft((d) => ({ ...d, steps: d.steps.filter((_, j) => j !== i) }))
  const moveStep = (i, dir) =>
    setDraft((d) => {
      const j = i + dir
      if (j < 0 || j >= d.steps.length) return d
      const steps = [...d.steps]
      ;[steps[i], steps[j]] = [steps[j], steps[i]]
      return { ...d, steps }
    })

  const agentName = (id) => agents.find((a) => a.id === id)?.name || '—'

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal glass teams" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2>👥 {t('teams')}</h2>
          <button className="modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        {mode === 'list' && (
          <>
            <p className="modal__hint">{t('teamsHint')}</p>
            <div className="teams__list">
              {teams.length === 0 && <div className="palette__empty">{t('teamsEmpty')}</div>}
              {teams.map((tm) => (
                <div className="team-card" key={tm.id}>
                  <div className="team-card__main">
                    <div className="team-card__name">{tm.name}</div>
                    <div className="team-card__flow">
                      {tm.steps.map((s, i) => (
                        <span key={i}>
                          {i > 0 && ' → '}
                          {agentName(s.agentId)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="team-card__actions">
                    <button
                      className="btn btn--primary btn--sm"
                      onClick={() => {
                        setRunTeamObj(tm)
                        setQuestion('')
                        setOutputs([])
                        outputsRef.current = []
                        setRunningStep(-1)
                        setMode('run')
                      }}
                    >
                      ▶ {t('teamRun')}
                    </button>
                    <button className="btn btn--ghost btn--sm" onClick={() => editTeam(tm)}>
                      ✎
                    </button>
                    <button className="btn btn--ghost btn--sm" onClick={() => deleteTeam(tm.id)}>
                      🗑
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button className="btn btn--primary" onClick={createTeam} disabled={agents.length === 0}>
              ＋ {t('teamCreate')}
            </button>
          </>
        )}

        {mode === 'edit' && draft && (
          <>
            <label className="field">
              <span className="field__label">{t('teamName')}</span>
              <input
                className="field__input"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder={t('teamNamePlaceholder')}
              />
            </label>
            <div className="field__label">{t('teamSteps')}</div>
            {draft.steps.map((s, i) => (
              <div className="team-step" key={i}>
                <span className="team-step__num">{i + 1}</span>
                <select
                  className="field__input"
                  value={s.agentId}
                  onChange={(e) => setStep(i, 'agentId', e.target.value)}
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <input
                  className="field__input"
                  placeholder={t('teamStepInstruction')}
                  value={s.instruction}
                  onChange={(e) => setStep(i, 'instruction', e.target.value)}
                />
                <button className="team-step__btn" onClick={() => moveStep(i, -1)} title="↑">
                  ↑
                </button>
                <button className="team-step__btn" onClick={() => moveStep(i, 1)} title="↓">
                  ↓
                </button>
                <button className="team-step__btn" onClick={() => removeStep(i)} title="✕">
                  ✕
                </button>
              </div>
            ))}
            <button className="btn btn--ghost btn--sm" onClick={addStep}>
              ＋ {t('teamAddStep')}
            </button>
            <div className="modal__actions">
              <button className="btn btn--ghost" onClick={() => setMode('list')}>
                {t('cancel')}
              </button>
              <button
                className="btn btn--primary"
                onClick={saveDraft}
                disabled={!draft.name.trim() || draft.steps.length === 0}
              >
                {t('saveAgent')}
              </button>
            </div>
          </>
        )}

        {mode === 'run' && runTeamObj && (
          <>
            <div className="teams__runhead">
              <button className="btn btn--ghost btn--sm" onClick={() => setMode('list')}>
                ← {t('teams')}
              </button>
              <strong>{runTeamObj.name}</strong>
            </div>
            <div className="roundtable__ask">
              <textarea
                className="field__input field__textarea"
                rows={2}
                placeholder={t('teamQuestionPlaceholder')}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <button
                className="btn btn--primary"
                onClick={run}
                disabled={!question.trim() || runningStep !== -1}
              >
                {runningStep !== -1 ? '…' : '▶ ' + t('teamRun')}
              </button>
            </div>
            <div className="teams__pipeline">
              {runTeamObj.steps.map((s, i) => (
                <div
                  className={'team-out' + (runningStep === i ? ' team-out--active' : '')}
                  key={i}
                >
                  <div className="team-out__head">
                    <span className="team-out__num">{i + 1}</span>
                    {agentName(s.agentId)}
                    {s.instruction ? ` — ${s.instruction}` : ''}
                  </div>
                  <div className="team-out__body msg__markdown">
                    {outputs[i] ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{outputs[i]}</ReactMarkdown>
                    ) : runningStep === i ? (
                      <span className="typing"><span /><span /><span /></span>
                    ) : (
                      <span className="rt-col__empty">—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
