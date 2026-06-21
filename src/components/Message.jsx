import React, { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeHighlight from 'rehype-highlight'
import rehypeKatex from 'rehype-katex'
import DOMPurify from 'dompurify'
import { MODELS } from '../lib/models.js'
import 'highlight.js/styles/github-dark.css'
import 'katex/dist/katex.min.css'

// Lazy-load mermaid (large: cytoscape + many diagram types) only when a diagram
// is actually rendered — keeps app startup fast.
let mermaidPromise = null
function getMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((m) => {
      const mer = m.default
      mer.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme:
          document.documentElement.getAttribute('data-theme') === 'light'
            ? 'default'
            : 'dark'
      })
      return mer
    })
  }
  return mermaidPromise
}

let mermaidSeq = 0

// Renders a ```mermaid block as an SVG diagram.
function MermaidBlock({ code }) {
  const ref = useRef(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    let cancelled = false
    mermaidSeq += 1
    const id = `mermaid-${mermaidSeq}`
    getMermaid()
      .then((mer) => mer.render(id, code))
      .then(({ svg }) => {
        if (!cancelled && ref.current) {
          ref.current.innerHTML = DOMPurify.sanitize(svg, {
            USE_PROFILES: { svg: true, svgFilters: true }
          })
        }
      })
      .catch((e) => setError(e.message || 'diagram error'))
    return () => {
      cancelled = true
    }
  }, [code])
  if (error) return <pre className="codeblock__pre">{code}</pre>
  return <div className="mermaid-block" ref={ref} />
}

// Flatten React children (incl. highlight spans) to plain text.
function toText(node) {
  if (node == null) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(toText).join('')
  if (node.props) return toText(node.props.children)
  return ''
}

function fmtNum(n) {
  if (typeof n !== 'number') return n
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2).replace(/\.0+$/, '') + 'M'
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k'
  return String(n)
}

// Renders a ```chart fenced block (JSON) as a horizontal bar chart.
function ChartBlock({ raw }) {
  let spec
  try {
    spec = JSON.parse(raw)
  } catch {
    return <pre className="codeblock__pre">{raw}</pre>
  }
  const data = Array.isArray(spec.data) ? spec.data : []
  const max = Math.max(1, ...data.map((d) => Math.abs(Number(d.value)) || 0))
  const unit = spec.unit || ''
  return (
    <div className="chartblock">
      {spec.title && <div className="chartblock__title">{spec.title}</div>}
      {data.map((d, i) => (
        <div className="chartblock__row" key={i}>
          <span className="chartblock__label" title={d.label}>
            {d.label}
          </span>
          <span className="chartblock__track">
            <span
              className="chartblock__bar"
              style={{ width: `${(Math.abs(Number(d.value)) / max) * 100}%` }}
            />
          </span>
          <span className="chartblock__value">
            {unit}
            {fmtNum(Number(d.value))}
          </span>
        </div>
      ))}
    </div>
  )
}

// Code block with a copy button. Detects the special "chart" language and
// renders a chart instead. Reads text via toText so highlight markup is fine.
function CodeBlock({ children, ...props }) {
  const ref = useRef(null)
  const [copied, setCopied] = useState(false)

  const codeEl = Array.isArray(children) ? children[0] : children
  const className = codeEl?.props?.className || ''
  if (className.includes('language-chart')) {
    return <ChartBlock raw={toText(codeEl).trim()} />
  }
  if (className.includes('language-mermaid')) {
    return <MermaidBlock code={toText(codeEl).trim()} />
  }
  if (className.includes('language-html') || className.includes('language-preview')) {
    return <HtmlPreview code={toText(codeEl)} />
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ref.current?.innerText || '')
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      /* ignore */
    }
  }
  return (
    <div className="codeblock">
      <button className="codeblock__copy" onClick={copy} title="Copy code">
        {copied ? '✓' : '⧉'}
      </button>
      <pre ref={ref} {...props}>
        {children}
      </pre>
    </div>
  )
}

// Responsive width presets for the live preview (design-tool feel).
const PREVIEW_WIDTHS = [
  { id: 'mobile', label: '375', w: 375, title: 'Mobile (375px)' },
  { id: 'tablet', label: '768', w: 768, title: 'Tablet (768px)' },
  { id: 'full', label: '↔', w: 0, title: 'Full width' }
]

// Live preview for ```html blocks: renders in a sandboxed iframe (no scripts).
function HtmlPreview({ code }) {
  const [tab, setTab] = useState('preview')
  const [copied, setCopied] = useState(false)
  const [full, setFull] = useState(false)
  const [width, setWidth] = useState('full')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      /* ignore */
    }
  }

  const download = () => {
    try {
      const blob = new Blob([code], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'nexus-design.html'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (!full) return
    const onKey = (e) => e.key === 'Escape' && setFull(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [full])

  const activeW = PREVIEW_WIDTHS.find((p) => p.id === width)
  const frameStyle = activeW && activeW.w ? { width: activeW.w, maxWidth: '100%' } : undefined

  const widthControl = (
    <div className="htmlprev__seg" role="group" aria-label="Preview width">
      {PREVIEW_WIDTHS.map((p) => (
        <button
          key={p.id}
          className={'htmlprev__segbtn' + (width === p.id ? ' htmlprev__segbtn--on' : '')}
          onClick={() => setWidth(p.id)}
          title={p.title}
        >
          {p.label}
        </button>
      ))}
    </div>
  )

  return (
    <div className="htmlprev">
      <div className="htmlprev__tabs">
        <button
          className={'htmlprev__tab' + (tab === 'preview' ? ' htmlprev__tab--on' : '')}
          onClick={() => setTab('preview')}
        >
          👁 Preview
        </button>
        <button
          className={'htmlprev__tab' + (tab === 'code' ? ' htmlprev__tab--on' : '')}
          onClick={() => setTab('code')}
        >
          {'</>'} Code
        </button>
        {tab === 'preview' && widthControl}
        <button className="htmlprev__copy" onClick={() => setFull(true)} title="Fullscreen">
          ⛶
        </button>
        <button className="htmlprev__copy" onClick={download} title="Save .html">
          ⬇
        </button>
        <button className="htmlprev__copy" onClick={copy} title="Copy">
          {copied ? '✓' : '⧉'}
        </button>
      </div>
      {tab === 'preview' ? (
        <div className="htmlprev__stage">
          <iframe
            className="htmlprev__frame"
            style={frameStyle}
            sandbox=""
            srcDoc={code}
            title="preview"
          />
        </div>
      ) : (
        <pre className="htmlprev__code">{code}</pre>
      )}

      {full && (
        <div className="htmlfull">
          <div className="htmlfull__bar">
            <span className="htmlfull__title">👁 Preview</span>
            {widthControl}
            <button className="htmlfull__close" onClick={() => setFull(false)}>
              ✕ Esc
            </button>
          </div>
          <div className="htmlfull__stage">
            <iframe
              className="htmlfull__frame"
              style={frameStyle}
              sandbox=""
              srcDoc={code}
              title="preview-full"
            />
          </div>
        </div>
      )}
    </div>
  )
}

const MARKDOWN_COMPONENTS = {
  pre: CodeBlock
}

// Only allow inline data:image URLs (blocks http/javascript: from a bad import).
function safeImage(url) {
  return typeof url === 'string' && url.startsWith('data:image/') ? url : null
}

function Message({
  index,
  role,
  content,
  attachments,
  agent,
  t,
  streaming,
  canAct,
  bookmarked,
  onRegenerate,
  onRegenerateModel,
  onEditResend,
  onToggleBookmark,
  onRemember,
  onFork
}) {
  const isUser = role === 'user'
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(false)
  const [regenMenu, setRegenMenu] = useState(false)
  const [draft, setDraft] = useState(content)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content || '')
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      /* ignore */
    }
  }

  const startEdit = () => {
    setDraft(content)
    setEditing(true)
  }

  const saveEdit = () => {
    setEditing(false)
    onEditResend?.(index, draft)
  }

  return (
    <div className={'msg ' + (isUser ? 'msg--user' : 'msg--assistant')}>
      <div
        className="msg__avatar"
        style={
          isUser
            ? undefined
            : {
                background: safeImage(agent.avatar)
                  ? `center/cover no-repeat url(${safeImage(agent.avatar)})`
                  : `linear-gradient(135deg, ${agent.color}, ${agent.color}99)`,
                boxShadow: `0 0 14px ${agent.color}55`
              }
        }
      >
        {isUser ? 'YOU' : safeImage(agent.avatar) ? '' : agent.name.slice(0, 2).toUpperCase()}
      </div>

      <div className="msg__col">
        {Array.isArray(attachments) && attachments.length > 0 && (
          <div className="msg__attachments">
            {attachments.map((a) =>
              a.kind === 'image' && safeImage(a.dataURL) ? (
                <img key={a.id} className="msg__attach-img" src={safeImage(a.dataURL)} alt={a.name} />
              ) : (
                <span key={a.id} className="msg__attach-file" title={a.name}>
                  {a.kind === 'pdf' ? '📄' : '📝'} {a.name}
                </span>
              )
            )}
          </div>
        )}
        {(content || !isUser || editing) && (
        <div className="msg__bubble">
          {editing ? (
            <div className="msg__edit">
              <textarea
                className="msg__edit-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={Math.min(10, draft.split('\n').length + 1)}
                autoFocus
              />
              <div className="msg__edit-actions">
                <button className="msg__edit-btn" onClick={() => setEditing(false)}>
                  {t('cancel')}
                </button>
                <button
                  className="msg__edit-btn msg__edit-btn--primary"
                  onClick={saveEdit}
                  disabled={!draft.trim()}
                >
                  {t('msgSend')}
                </button>
              </div>
            </div>
          ) : isUser ? (
            <div className="msg__text">{content}</div>
          ) : (
            <div className="msg__markdown">
              {streaming && !content ? (
                <span className="typing" aria-label="…">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkMath]}
                  // Skip syntax highlighting while streaming — re-highlighting on
                  // every token is the main cause of lag. Applied once at the end.
                  rehypePlugins={streaming ? [] : [rehypeHighlight, rehypeKatex]}
                  components={MARKDOWN_COMPONENTS}
                >
                  {content || ''}
                </ReactMarkdown>
              )}
              {streaming && content && <span className="msg__cursor" />}
            </div>
          )}
        </div>
        )}

        {!editing && !streaming && (
          <div className="msg__actions">
            <button className="msg__action" onClick={copy} title={t('copy')}>
              {copied ? '✓ ' + t('copied') : '⧉ ' + t('copy')}
            </button>
            {isUser && canAct && (
              <button className="msg__action" onClick={startEdit} title={t('edit')}>
                ✎ {t('edit')}
              </button>
            )}
            {!isUser && canAct && (
              <button
                className="msg__action"
                onClick={() => onRegenerate?.(index)}
                title={t('regenerate')}
              >
                ↻ {t('regenerate')}
              </button>
            )}
            {!isUser && canAct && (
              <div className="msg__regen">
                <button
                  className="msg__action"
                  onClick={() => setRegenMenu((v) => !v)}
                  title={t('regenerateWith')}
                >
                  ⇄ {t('model')} ▾
                </button>
                {regenMenu && (
                  <div className="msg__regen-menu">
                    {MODELS.map((m) => (
                      <button
                        key={m.id}
                        className="msg__regen-opt"
                        onClick={() => {
                          setRegenMenu(false)
                          onRegenerateModel?.(index, m.id)
                        }}
                      >
                        {m.short}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {!isUser && (
              <button
                className={'msg__action' + (bookmarked ? ' msg__action--on' : '')}
                onClick={() => onToggleBookmark?.(index)}
                title={t('bookmark')}
              >
                {bookmarked ? '★' : '☆'} {t('bookmark')}
              </button>
            )}
            <button
              className="msg__action"
              onClick={() => onRemember?.(index)}
              title={t('rememberThis')}
            >
              📌 {t('rememberThis')}
            </button>
            {canAct && (
              <button
                className="msg__action"
                onClick={() => onFork?.(index)}
                title={t('forkHere')}
              >
                🌿 {t('forkHere')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// Memoize so only the streaming message re-renders as tokens arrive.
export default React.memo(Message)
