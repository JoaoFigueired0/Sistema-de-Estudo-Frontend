import { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { MODALITY_COLORS, type SavedDoc } from '../../lib/editorDocs'
import { loadMemory, buildMemoryContext } from '../../lib/memory'

function htmlToText(html: string): string {
  const div = document.createElement('div')
  div.innerHTML = html
  return (div.innerText || div.textContent || '').trim()
}

interface Props {
  docs: SavedDoc[]
  onClose: () => void
}

export function BoardAnalysisPanel({ docs, onClose }: Props) {
  const [analysis, setAnalysis] = useState<string | null>(null)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const docKey = docs.map((d) => d.id).join(',')

  useEffect(() => {
    if (docs.length === 0) { setAnalysis(null); return }

    abortRef.current?.abort()
    abortRef.current = new AbortController()

    setLoading(true)
    setError(null)
    setAnalysis(null)

    const payload = docs.map((d) => ({
      title:    d.title || 'Sem título',
      content:  htmlToText(d.content),
      modality: d.modality ?? undefined,
    }))

    const mem = loadMemory()
    const memoryContext = mem ? buildMemoryContext(mem) : undefined

    api.analyze.run(payload, memoryContext)
      .then((res) => { setAnalysis(res.analysis) })
      .catch((e: Error) => { if (e.message !== 'aborted') setError(e.message) })
      .finally(() => setLoading(false))

    return () => abortRef.current?.abort()
  }, [docKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const isSingle    = docs.length === 1
  const firstDoc    = docs[0]
  const mc          = firstDoc?.modality ? MODALITY_COLORS[firstDoc.modality] : null
  const accentColor = mc?.color ?? 'var(--accent)'

  return (
    <aside style={{
      width: 340, minWidth: 340,
      display: 'flex', flexDirection: 'column',
      background: 'var(--bg-surface)',
      borderLeft: '1px solid var(--border)',
      overflow: 'hidden',
    }}>

      {/* ── Header ──────────────────────────────────────────── */}
      <div style={{
        padding: '14px 18px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'flex-start', gap: 10, flexShrink: 0,
      }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 11, fontWeight: 700, letterSpacing: 0.6,
            color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4,
          }}>
            {isSingle ? 'Análise do documento' : `Análise comparativa · ${docs.length} documentos`}
          </div>
          {isSingle && firstDoc && (
            <div style={{
              fontSize: 13, fontWeight: 600, color: 'var(--text-primary)',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {firstDoc.title || 'Sem título'}
            </div>
          )}
          {!isSingle && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
              {docs.map((d) => {
                const c = d.modality ? MODALITY_COLORS[d.modality] : null
                return (
                  <span key={d.id} style={{
                    fontSize: 10, padding: '1px 7px', borderRadius: 10,
                    background: c ? c.bg : 'var(--bg-elevated)',
                    color: c ? c.color : 'var(--text-muted)',
                    border: `1px solid ${c ? c.border : 'var(--border)'}`,
                    whiteSpace: 'nowrap', maxWidth: 120,
                    overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {d.title || 'Sem título'}
                  </span>
                )
              })}
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none', border: 'none',
            color: 'var(--text-muted)', cursor: 'pointer',
            fontSize: 20, lineHeight: 1, padding: 2, flexShrink: 0,
            marginTop: -2,
          }}
        >×</button>
      </div>

      {/* ── Body (scrollable) ───────────────────────────────── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px' }}>

        {/* Loading */}
        {loading && (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            gap: 14, padding: '40px 0', color: 'var(--text-muted)',
          }}>
            <svg
              width="22" height="22" viewBox="0 0 24 24" fill="none"
              stroke={accentColor} strokeWidth="2.5" strokeLinecap="round"
              style={{ animation: 'spin 1s linear infinite' }}
            >
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
            <span style={{ fontSize: 12, textAlign: 'center', lineHeight: 1.5 }}>
              Gerando análise{docs.length > 1 ? ' comparativa' : ''}…
            </span>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div style={{
            padding: '12px 14px', borderRadius: 8,
            background: '#120808', border: '1px solid #ef444444',
            fontSize: 12, color: '#fca5a5', lineHeight: 1.5,
          }}>
            {error}
          </div>
        )}

        {/* Analysis text */}
        {analysis && !loading && (() => {
          const paragraphs = analysis.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
          return (
            <div>
              {/* Accent divider */}
              <div style={{
                width: 28, height: 2,
                background: accentColor,
                borderRadius: 1, marginBottom: 18,
                opacity: 0.7,
              }} />

              {paragraphs.map((para, i) => (
                <p key={i} style={{
                  margin: 0,
                  marginBottom: i < paragraphs.length - 1 ? '1.35em' : 0,
                  fontSize: 13.5,
                  lineHeight: 1.8,
                  color: 'var(--text-primary)',
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  textAlign: 'justify',
                  hyphens: 'auto',
                }}>
                  {para}
                </p>
              ))}

              {/* Footer metadata */}
              <div style={{
                marginTop: 24, paddingTop: 14,
                borderTop: '1px solid var(--border)',
                display: 'flex', flexDirection: 'column', gap: 3,
              }}>
                {docs.map((d) => (
                  <div key={d.id} style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    fontSize: 10, color: 'var(--text-muted)',
                  }}>
                    {d.modality && (
                      <span style={{
                        width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
                        background: MODALITY_COLORS[d.modality].color,
                      }} />
                    )}
                    <span style={{
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {d.title || 'Sem título'}
                    </span>
                    {d.modality && (
                      <span style={{ color: MODALITY_COLORS[d.modality].color, flexShrink: 0 }}>
                        {d.modality}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })()}
      </div>
    </aside>
  )
}
