import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '../../lib/api'
import { RichNoteEditor } from './RichNoteEditor'

interface Props {
  open: boolean
  onClose: () => void
  contextId: string
}

function fmtTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export function ContextNotesDrawer({ open, onClose, contextId }: Props) {
  const [content, setContent]   = useState('')
  const [status, setStatus]     = useState<'idle' | 'saving' | 'saved'>('idle')
  const [savedAt, setSavedAt]   = useState<string | null>(null)
  const debounceRef             = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loadedCtxRef            = useRef<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (loadedCtxRef.current === contextId) return
    loadedCtxRef.current = contextId
    setContent('')
    setStatus('idle')
    setSavedAt(null)

    api.notes.getContext(contextId).then((res) => {
      setContent(res.content ?? '')
      if (res.updatedAt) setSavedAt(res.updatedAt)
    }).catch(() => {})
  }, [open, contextId])

  function handleChange(html: string) {
    setContent(html)
    setStatus('saving')

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await api.notes.saveContext(contextId, html)
        setSavedAt(res.updatedAt)
        setStatus('saved')
      } catch {
        setStatus('idle')
      }
    }, 1500)
  }

  const statusLabel =
    status === 'saving' ? 'Salvando...'
    : savedAt ? `Salvo às ${fmtTime(savedAt)}`
    : 'Não salvo'

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed', inset: 0, zIndex: 48,
              background: 'rgba(0,0,0,0.3)',
              backdropFilter: 'blur(2px)',
            }}
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            style={{
              position: 'fixed',
              bottom: 0, left: 0, right: 0,
              height: 380,
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border)',
              borderRadius: '20px 20px 0 0',
              display: 'flex', flexDirection: 'column',
              zIndex: 50,
              boxShadow: '0 -8px 40px rgba(0,0,0,0.5)',
            }}
          >
            {/* Drag handle */}
            <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 6px' }}>
              <div className="drag-handle-pill" />
            </div>

            {/* Header */}
            <div style={{
              display: 'flex', alignItems: 'center',
              padding: '4px 18px 12px', gap: 10,
              borderBottom: '1px solid var(--border)',
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2" strokeLinecap="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
              <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', flex: 1 }}>
                Notas do Contexto
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                {status === 'saving' && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M2 12h4M18 12h4"/>
                  </svg>
                )}
                {status === 'saved' && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="3" strokeLinecap="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                )}
                {statusLabel}
              </span>
              <button
                onClick={onClose}
                style={{
                  background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                  borderRadius: 6, color: 'var(--text-muted)', cursor: 'pointer',
                  width: 28, height: 28, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 16, transition: 'all 0.15s',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)' }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)' }}
              >
                ×
              </button>
            </div>

            {/* Editor */}
            <div style={{
              flex: 1, padding: '12px 14px 14px',
              display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden',
            }}>
              <RichNoteEditor
                sessionKey={contextId}
                initialContent={content}
                onChange={handleChange}
                contextId={contextId}
                placeholder="Escreva notas sobre este contexto..."
              />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
