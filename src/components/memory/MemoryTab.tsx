import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_MEMORY, MEMORY_KEY, type MemoryData } from '../../lib/memory'

// ── JSON syntax highlighter ────────────────────────────────────
function highlight(json: string): string {
  const escaped = json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  return escaped.replace(
    /("(?:\\u[\dA-Fa-f]{4}|\\[^u]|[^\\"])*"(\s*:)?|true|false|null|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    (match) => {
      if (/^"/.test(match)) {
        return /:$/.test(match)
          ? `<span style="color:#00e5ff">${match}</span>`   // key — accent
          : `<span style="color:#4ade80">${match}</span>`   // string — green
      }
      if (match === 'true' || match === 'false')
        return `<span style="color:#a78bfa">${match}</span>` // boolean — purple
      if (match === 'null')
        return `<span style="color:#f87171">${match}</span>` // null — red
      return `<span style="color:#fb923c">${match}</span>`   // number — orange
    }
  )
}

const FONT = "'JetBrains Mono', 'Fira Code', 'Courier New', monospace"
const FS   = 12.5
const LH   = 1.65
const PAD  = 16

// ── MemoryTab ──────────────────────────────────────────────────
export function MemoryTab() {
  const defaultText = useMemo(() => JSON.stringify(DEFAULT_MEMORY, null, 2), [])

  const [text, setText] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(MEMORY_KEY)
      if (raw) return JSON.stringify(JSON.parse(raw), null, 2)
    } catch {}
    return defaultText
  })

  const [saved,   setSaved]   = useState(false)
  const [flash,   setFlash]   = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const preRef      = useRef<HTMLPreElement>(null)

  // ── Validation ────────────────────────────────────────────
  const parseResult = useMemo<{ ok: true; data: MemoryData } | { ok: false; msg: string }>(() => {
    try {
      const data = JSON.parse(text) as MemoryData
      return { ok: true, data }
    } catch (e) {
      return { ok: false, msg: (e as SyntaxError).message }
    }
  }, [text])

  const isValid = parseResult.ok

  // ── Sync pre scroll with textarea ─────────────────────────
  const syncScroll = useCallback(() => {
    if (preRef.current && textareaRef.current) {
      preRef.current.scrollTop  = textareaRef.current.scrollTop
      preRef.current.scrollLeft = textareaRef.current.scrollLeft
    }
  }, [])

  // ── Save ──────────────────────────────────────────────────
  const handleSave = useCallback(() => {
    if (!isValid) return
    localStorage.setItem(MEMORY_KEY, JSON.stringify((parseResult as { ok: true; data: MemoryData }).data))
    setSaved(true)
    setFlash(true)
    setTimeout(() => setFlash(false), 1200)
    setTimeout(() => setSaved(false), 3000)
  }, [isValid, parseResult])

  // ── Restore default ───────────────────────────────────────
  const handleRestore = useCallback(() => {
    setText(defaultText)
    setSaved(false)
  }, [defaultText])

  // ── Tab key support ───────────────────────────────────────
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      const ta  = e.currentTarget
      const s   = ta.selectionStart
      const end = ta.selectionEnd
      const next = text.substring(0, s) + '  ' + text.substring(end)
      setText(next)
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 2 })
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault()
      handleSave()
    }
  }, [text, handleSave])

  // ── Detect saved-state drift when user edits ──────────────
  useEffect(() => { setSaved(false) }, [text])

  const statusColor = isValid ? '#4ade80' : '#f87171'
  const statusLabel = isValid ? 'Memória válida' : 'JSON inválido'

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      background: 'var(--bg-base)',
    }}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div style={{
        padding: '18px 24px 14px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: -0.3 }}>
              Memória
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Contexto persistente injetado nas análises da IA
            </div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Status pill */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '4px 12px', borderRadius: 20,
              background: isValid ? '#4ade8018' : '#f8717118',
              border: `1px solid ${isValid ? '#4ade8044' : '#f8717144'}`,
              fontSize: 11, fontWeight: 700, color: statusColor,
              transition: 'all 0.2s',
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: '50%',
                background: statusColor,
                boxShadow: flash ? `0 0 8px ${statusColor}` : 'none',
                transition: 'box-shadow 0.3s',
              }} />
              {saved ? 'Memória ativa' : statusLabel}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={handleSave}
            disabled={!isValid}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 16px', borderRadius: 7,
              background: isValid ? 'var(--accent)' : 'var(--bg-elevated)',
              border: 'none',
              color: isValid ? '#000' : 'var(--text-muted)',
              fontSize: 12, fontWeight: 700,
              cursor: isValid ? 'pointer' : 'not-allowed',
              transition: 'all 0.15s',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
              <polyline points="17 21 17 13 7 13 7 21"/>
              <polyline points="7 3 7 8 15 8"/>
            </svg>
            Salvar memória
            <span style={{ fontSize: 10, opacity: 0.7 }}>⌘S</span>
          </button>

          <button
            onClick={handleRestore}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 7,
              background: 'var(--bg-elevated)', border: '1px solid var(--border)',
              color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-hover)' }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)' }}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
            Restaurar padrão
          </button>
        </div>
      </div>

      {/* ── JSON Editor ────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '16px 24px 24px' }}>

        {/* Error banner */}
        {!isValid && (
          <div style={{
            padding: '8px 14px', marginBottom: 10, borderRadius: 7, flexShrink: 0,
            background: '#120808', border: '1px solid #f8717144',
            fontSize: 11, color: '#fca5a5', fontFamily: FONT,
          }}>
            {(parseResult as { ok: false; msg: string }).msg}
          </div>
        )}

        {/* Editor area */}
        <div style={{
          flex: 1, position: 'relative',
          borderRadius: 10, overflow: 'hidden',
          border: `1px solid ${isValid ? 'var(--border)' : '#f87171'}`,
          background: 'var(--bg-elevated)',
          transition: 'border-color 0.2s',
          boxShadow: isValid ? 'none' : '0 0 0 2px #f8717120',
        }}>
          {/* Line numbers */}
          <div style={{
            position: 'absolute', top: 0, left: 0, bottom: 0, width: 40,
            background: 'var(--bg-surface)',
            borderRight: '1px solid var(--border)',
            overflowY: 'hidden',
            pointerEvents: 'none',
            paddingTop: PAD,
            zIndex: 2,
          }}>
            {text.split('\n').map((_, i) => (
              <div key={i} style={{
                height: `${FS * LH}px`,
                lineHeight: `${FS * LH}px`,
                fontSize: FS - 1,
                color: 'var(--text-muted)',
                textAlign: 'right',
                paddingRight: 8,
                fontFamily: FONT,
                opacity: 0.5,
              }}>
                {i + 1}
              </div>
            ))}
          </div>

          {/* Highlighted pre (read-only overlay) */}
          <pre
            ref={preRef}
            aria-hidden="true"
            style={{
              position: 'absolute', top: 0, left: 40, right: 0, bottom: 0,
              margin: 0, padding: PAD,
              fontFamily: FONT, fontSize: FS, lineHeight: LH,
              color: 'var(--text-secondary)',
              whiteSpace: 'pre-wrap', wordBreak: 'break-all',
              overflow: 'hidden', pointerEvents: 'none',
              tabSize: 2,
            }}
            dangerouslySetInnerHTML={{ __html: highlight(text) }}
          />

          {/* Textarea (invisible text, visible caret) */}
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            style={{
              position: 'absolute', top: 0, left: 40, right: 0, bottom: 0,
              margin: 0, padding: PAD,
              fontFamily: FONT, fontSize: FS, lineHeight: LH,
              color: 'transparent',
              caretColor: 'var(--text-primary)',
              background: 'transparent',
              border: 'none', outline: 'none', resize: 'none',
              whiteSpace: 'pre-wrap', wordBreak: 'break-all',
              overflowY: 'auto', tabSize: 2,
              zIndex: 1,
            }}
          />
        </div>

        {/* Hint */}
        <div style={{
          marginTop: 10, fontSize: 11, color: 'var(--text-muted)',
          display: 'flex', gap: 16, flexShrink: 0,
        }}>
          <span>Tab → indenta 2 espaços</span>
          <span>⌘S → salva</span>
          <span>Editado manualmente pelo usuário</span>
        </div>
      </div>
    </div>
  )
}
