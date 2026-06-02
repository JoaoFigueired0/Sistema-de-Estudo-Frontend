import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useExtraction } from '../../hooks/useExtraction';
import { useStore } from '../../lib/store';
import { api } from '../../lib/api';
import type { ExtractionResult } from '../../lib/api';

const backdrop = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit:    { opacity: 0 },
};

function useMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768)
  useEffect(() => {
    const h = () => setMobile(window.innerWidth < 768)
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])
  return mobile
}

type Mode = 'text' | 'url';

interface UrlResult extends ExtractionResult {
  sourceUrl: string;
}

interface Props { open: boolean; onClose: () => void }

export function ExtractionModal({ open, onClose }: Props) {
  const { contexts, activeContextId } = useStore();
  const { extract, loading }          = useExtraction();
  const mobile = useMobile();

  const [mode,      setMode]      = useState<Mode>('text');
  const [text,      setText]      = useState('');
  const [url,       setUrl]       = useState('');
  const [contextId, setContextId] = useState<string>('');
  const [result,    setResult]    = useState<UrlResult | null>(null);
  const [urlLoading, setUrlLoading] = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setContextId(activeContextId ?? contexts[0]?.id ?? '');
      setResult(null);
      setError(null);
    }
  }, [open, activeContextId, contexts]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleModeChange = (next: Mode) => {
    setMode(next);
    setText('');
    setUrl('');
    setResult(null);
    setError(null);
  };

  const handleExtract = useCallback(async () => {
    if (mode === 'text') {
      if (!text.trim() || !contextId) return;
      setError(null);
      try {
        const res = await extract(text, contextId);
        setResult({ ...res, sourceUrl: '' });
        setText('');
      } catch (e: unknown) {
        setError((e as Error).message);
      }
    } else {
      if (!url.trim() || !contextId) return;
      setError(null);
      setUrlLoading(true);
      try {
        const res = await api.extract.extractUrl(url, contextId);
        setResult(res);
        setUrl('');
      } catch (e: unknown) {
        setError((e as Error).message);
      } finally {
        setUrlLoading(false);
      }
    }
  }, [mode, text, url, contextId, extract]);

  const isLoading = mode === 'text' ? loading : urlLoading;
  const canSubmit = mode === 'text' ? !!text.trim() && !!contextId : !!url.trim() && !!contextId;

  const modalVariants = mobile ? {
    initial: { y: '100%', opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit:    { y: '100%', opacity: 0 },
    transition: { type: 'spring', damping: 30, stiffness: 300 },
  } : {
    initial: { opacity: 0, scale: 0.96, y: 12 },
    animate: { opacity: 1, scale: 1,    y: 0  },
    exit:    { opacity: 0, scale: 0.96, y: 12 },
    transition: { type: 'spring', damping: 28, stiffness: 300 },
  };

  const modalStyle: React.CSSProperties = mobile ? {
    position: 'fixed',
    bottom: 0, left: 0, right: 0,
    maxHeight: '92vh',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: '20px 20px 0 0',
    display: 'flex', flexDirection: 'column', overflow: 'hidden',
    boxShadow: '0 -8px 40px rgba(0,0,0,0.6)',
  } : {
    width: 580, maxWidth: 'calc(100vw - 32px)',
    maxHeight: '84vh',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: 14,
    display: 'flex', flexDirection: 'column', overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0,0,0,0.7)',
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          {...backdrop}
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: mobile ? 'flex-end' : 'center',
            justifyContent: 'center',
          }}
        >
          <motion.div {...modalVariants} style={modalStyle} onClick={(e) => e.stopPropagation()}>
            {/* Mobile drag handle */}
            {mobile && (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 4px' }}>
                <div className="drag-handle-pill" />
              </div>
            )}

            {/* Header */}
            <div style={{
              padding: mobile ? '8px 20px 14px' : '16px 20px',
              borderBottom: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              flexShrink: 0,
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)', letterSpacing: -0.3 }}>
                  Extrair Conhecimento
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  Identifique entidades e relações de um texto
                </div>
              </div>
              <button
                onClick={onClose}
                style={{
                  background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                  borderRadius: 8, color: 'var(--text-muted)', cursor: 'pointer',
                  width: 32, height: 32, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 18, transition: 'all 0.15s', flexShrink: 0,
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)' }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)' }}
              >
                ×
              </button>
            </div>

            {/* Body */}
            <div style={{
              display: 'flex', flexDirection: 'column', gap: 16,
              padding: '16px 20px', overflowY: 'auto', flex: 1,
            }}>
              {/* Mode toggle */}
              <div style={{
                display: 'flex', gap: 0,
                background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                borderRadius: 9, padding: 3,
              }}>
                {(['text', 'url'] as Mode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => handleModeChange(m)}
                    style={{
                      flex: 1, padding: '7px 16px', borderRadius: 7,
                      background: mode === m ? 'var(--bg-surface)' : 'transparent',
                      border: mode === m ? '1px solid var(--border)' : '1px solid transparent',
                      color: mode === m ? 'var(--text-primary)' : 'var(--text-muted)',
                      fontSize: 13, fontWeight: mode === m ? 600 : 400, cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                  >
                    {m === 'text' ? 'Texto' : 'URL'}
                  </button>
                ))}
              </div>

              {/* Context selector */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{
                  fontSize: 10, color: 'var(--text-muted)',
                  textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700,
                }}>
                  Contexto alvo
                </label>
                <select
                  value={contextId}
                  onChange={(e) => setContextId(e.target.value)}
                  style={{
                    padding: '9px 12px',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: 8, color: 'var(--text-primary)',
                    fontSize: 13, outline: 'none', cursor: 'pointer',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={(e) => { (e.currentTarget as HTMLSelectElement).style.borderColor = 'var(--accent)' }}
                  onBlur={(e) => { (e.currentTarget as HTMLSelectElement).style.borderColor = 'var(--border)' }}
                >
                  {contexts.length === 0 && (
                    <option value="">Nenhum contexto disponível</option>
                  )}
                  {contexts.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Textarea (text mode) */}
              {mode === 'text' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label style={{
                      fontSize: 10, color: 'var(--text-muted)',
                      textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700,
                    }}>
                      Texto
                    </label>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {text.length} chars
                    </span>
                  </div>
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Cole ou escreva o texto aqui..."
                    rows={mobile ? 6 : 9}
                    style={{
                      padding: '10px 12px',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 8, color: 'var(--text-primary)',
                      fontSize: 13, resize: 'vertical', fontFamily: 'inherit',
                      outline: 'none', lineHeight: 1.65, transition: 'border-color 0.15s',
                    }}
                    onFocus={(e) => { (e.currentTarget as HTMLTextAreaElement).style.borderColor = 'var(--accent)' }}
                    onBlur={(e) => { (e.currentTarget as HTMLTextAreaElement).style.borderColor = 'var(--border)' }}
                  />
                </div>
              )}

              {/* URL input */}
              {mode === 'url' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{
                    fontSize: 10, color: 'var(--text-muted)',
                    textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700,
                  }}>
                    URL da página
                  </label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && canSubmit && !isLoading && handleExtract()}
                    placeholder="https://..."
                    style={{
                      padding: '10px 12px',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 8, color: 'var(--text-primary)',
                      fontSize: 13, fontFamily: 'inherit',
                      outline: 'none', transition: 'border-color 0.15s',
                    }}
                    onFocus={(e) => { (e.currentTarget as HTMLInputElement).style.borderColor = 'var(--accent)' }}
                    onBlur={(e) => { (e.currentTarget as HTMLInputElement).style.borderColor = 'var(--border)' }}
                  />
                </div>
              )}

              {/* Error */}
              {error && (
                <div style={{
                  padding: '10px 14px', display: 'flex', alignItems: 'flex-start', gap: 10,
                  background: '#120808', border: '1px solid #ef444444', borderRadius: 8,
                  fontSize: 13, color: '#fca5a5',
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2.5" strokeLinecap="round" style={{ flexShrink: 0, marginTop: 1 }}>
                    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><circle cx="12" cy="16" r="0.5" fill="currentColor"/>
                  </svg>
                  {error}
                </div>
              )}

              {/* Result preview */}
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    padding: '14px 16px',
                    background: 'var(--accent-dim)',
                    border: '1px solid #00e5ff40',
                    borderRadius: 10,
                  }}
                >
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12,
                  }}>
                    <span style={{
                      width: 20, height: 20, borderRadius: '50%',
                      background: '#00e5ff20', border: '1px solid var(--accent)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </span>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--accent)' }}>
                      Extração concluída
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 20 }}>
                    <div>
                      <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)' }}>
                        {result.entities.length}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 5 }}>entidades</span>
                    </div>
                    <div>
                      <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)' }}>
                        {result.edges.length}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 5 }}>relações</span>
                    </div>
                  </div>
                  {result.sourceUrl && (
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                      Fonte: {result.sourceUrl}
                    </p>
                  )}
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    Dados persistidos · grafo atualizado
                  </p>
                </motion.div>
              )}
            </div>

            {/* Footer */}
            <div style={{
              padding: '12px 20px',
              borderTop: '1px solid var(--border)',
              display: 'flex', gap: 10, justifyContent: 'flex-end',
              flexShrink: 0, background: 'var(--bg-surface)',
            }}>
              <button
                onClick={onClose}
                style={{
                  padding: '9px 18px',
                  background: 'none', border: '1px solid var(--border)',
                  borderRadius: 8, color: 'var(--text-secondary)',
                  fontSize: 13, cursor: 'pointer', transition: 'all 0.15s',
                  minHeight: 44,
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-hover)' }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)' }}
              >
                {result ? 'Fechar' : 'Cancelar'}
              </button>
              {!result && (
                <button
                  onClick={handleExtract}
                  disabled={isLoading || !canSubmit}
                  style={{
                    padding: '9px 22px', minHeight: 44,
                    background: isLoading || !canSubmit ? 'var(--bg-elevated)' : 'var(--accent)',
                    border: 'none', borderRadius: 8,
                    color: isLoading || !canSubmit ? 'var(--text-muted)' : '#000',
                    fontSize: 13, fontWeight: 700,
                    cursor: isLoading || !canSubmit ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: 8,
                    boxShadow: isLoading || !canSubmit ? 'none' : 'var(--shadow-accent)',
                    transition: 'all 0.15s',
                  }}
                >
                  {isLoading && (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                    </svg>
                  )}
                  {isLoading
                    ? (mode === 'url' ? 'Buscando...' : 'Extraindo...')
                    : 'Extrair'}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
