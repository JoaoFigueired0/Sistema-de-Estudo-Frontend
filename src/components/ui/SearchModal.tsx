import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../lib/api';
import { entityColor } from '../../lib/graphTransform';
import { useStore } from '../../lib/store';
import type { SearchResult } from '../../lib/api';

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

function scoreBadge(score: number): React.ReactNode {
  const color =
    score >= 0.8 ? '#22c55e' :
    score >= 0.5 ? '#eab308' : '#6b7280';
  const bg =
    score >= 0.8 ? '#22c55e20' :
    score >= 0.5 ? '#eab30820' : '#6b728020';
  const border =
    score >= 0.8 ? '#22c55e40' :
    score >= 0.5 ? '#eab30840' : '#6b728040';

  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 4,
      background: bg, border: `1px solid ${border}`,
      color, fontSize: 10, fontWeight: 700, flexShrink: 0,
    }}>
      {score.toFixed(2)}
    </span>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  contextId: string;
}

export function SearchModal({ open, onClose, contextId }: Props) {
  const { setSelectedNodeId } = useStore();
  const mobile = useMobile();

  const [query, setQuery]       = useState('');
  const [results, setResults]   = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const debounceRef             = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef                = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setResults([]);
    setSearched(false);
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!query.trim()) {
      setResults([]);
      setSearched(false);
      setSearching(false);
      return;
    }

    setSearching(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await api.search.query(query, contextId);
        setResults(res);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
        setSearched(true);
      }
    }, 400);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, contextId]);

  function handleSelect(entityId: string) {
    setSelectedNodeId(entityId);
    onClose();
  }

  const modalVariants = mobile ? {
    initial: { y: '100%', opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit:    { y: '100%', opacity: 0 },
    transition: { type: 'spring', damping: 30, stiffness: 300 },
  } : {
    initial:    { opacity: 0, scale: 0.97, y: 12 },
    animate:    { opacity: 1, scale: 1,    y: 0  },
    exit:       { opacity: 0, scale: 0.97, y: 12 },
    transition: { type: 'spring', damping: 28, stiffness: 300 },
  };

  const modalStyle: React.CSSProperties = mobile ? {
    position: 'fixed',
    bottom: 0, left: 0, right: 0,
    maxHeight: '90vh',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: '20px 20px 0 0',
    display: 'flex', flexDirection: 'column', overflow: 'hidden',
    boxShadow: '0 -8px 40px rgba(0,0,0,0.7)',
  } : {
    width: 600, maxWidth: 'calc(100vw - 32px)',
    maxHeight: '80vh',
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

            {/* Search input row */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: mobile ? '8px 16px 14px' : '14px 18px',
              borderBottom: '1px solid var(--border)', flexShrink: 0,
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar entidades, conceitos..."
                style={{
                  flex: 1, background: 'none', border: 'none',
                  outline: 'none', color: 'var(--text-primary)',
                  fontSize: 16, fontFamily: 'inherit',
                }}
              />
              {searching ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite', flexShrink: 0 }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                </svg>
              ) : query && (
                <button
                  onClick={() => setQuery('')}
                  style={{
                    background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                    borderRadius: 6, color: 'var(--text-muted)', cursor: 'pointer',
                    width: 26, height: 26, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 16, flexShrink: 0,
                    transition: 'all 0.12s',
                  }}
                >
                  ×
                </button>
              )}
              <button
                onClick={onClose}
                style={{
                  background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                  borderRadius: 6, color: 'var(--text-muted)', cursor: 'pointer',
                  padding: '4px 10px', fontSize: 11, fontWeight: 600,
                  flexShrink: 0, transition: 'all 0.15s',
                }}
              >
                Esc
              </button>
            </div>

            {/* Results area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
              {!query.trim() ? (
                <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', padding: '32px 0' }}>
                  Digite para buscar entidades e conceitos...
                </p>
              ) : searched && results.length === 0 ? (
                <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', padding: '32px 0' }}>
                  Nenhum resultado para "{query}"
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {results.map((r) => {
                    const color = entityColor(r.entity.type);
                    return (
                      <button
                        key={r.entity.id}
                        onClick={() => handleSelect(r.entity.id)}
                        style={{
                          width: '100%',
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border)',
                          borderRadius: 10, padding: '12px 14px',
                          cursor: 'pointer', textAlign: 'left',
                          display: 'flex', flexDirection: 'column', gap: 10,
                          transition: 'all 0.12s',
                        }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent)';
                          (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-elevated)';
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
                        }}
                      >
                        {/* Entity name + score */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            padding: '2px 7px', borderRadius: 4,
                            background: `${color}20`, border: `1px solid ${color}40`,
                            color, fontSize: 10, fontWeight: 700,
                            textTransform: 'uppercase', letterSpacing: 0.5, flexShrink: 0,
                          }}>
                            {r.entity.type}
                          </span>
                          <span style={{ flex: 1, fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', textAlign: 'left' }}>
                            {r.entity.name}
                          </span>
                          {scoreBadge(r.score)}
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </div>

                        {/* Documents */}
                        {r.documents.length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              Em {r.documents.length} documento{r.documents.length > 1 ? 's' : ''}:
                            </span>
                            {r.documents.slice(0, 3).map((d, i) => (
                              <div key={i} style={{ display: 'flex', gap: 6, fontSize: 11, color: 'var(--text-secondary)', alignItems: 'flex-start' }}>
                                <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>•</span>
                                <span style={{ fontWeight: 600, color: 'var(--text-muted)', flexShrink: 0, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {d.document.name}
                                </span>
                                {d.passage && (
                                  <span style={{
                                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                    color: 'var(--text-muted)', flex: 1,
                                  }}>
                                    — &ldquo;{d.passage}&rdquo;
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Related entities */}
                        {r.relatedEntities.length > 0 && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Relacionadas:</span>
                            {r.relatedEntities.slice(0, 5).map((rel, i) => (
                              <span key={i} style={{
                                fontSize: 11, padding: '1px 7px', borderRadius: 4,
                                background: 'var(--bg-surface)',
                                border: '1px solid var(--border)',
                                color: 'var(--text-secondary)',
                              }}>
                                {rel.entity.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
