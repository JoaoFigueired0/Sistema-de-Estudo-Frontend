import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../lib/api';
import { entityColor } from '../../lib/graphTransform';
import type { Document, Entity } from '../../lib/api';

const backdrop = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit:    { opacity: 0 },
};

const modal = {
  initial:    { opacity: 0, scale: 0.95, y: 16 },
  animate:    { opacity: 1, scale: 1,    y: 0  },
  exit:       { opacity: 0, scale: 0.95, y: 16 },
  transition: { type: 'spring', damping: 28, stiffness: 300 },
};

function statusStyle(status: Document['status']): React.CSSProperties {
  const map: Record<Document['status'], { bg: string; color: string }> = {
    done:       { bg: '#22c55e22', color: '#22c55e' },
    processing: { bg: '#eab30822', color: '#eab308' },
    pending:    { bg: '#6b728022', color: '#6b7280' },
    error:      { bg: '#ef444422', color: '#f87171' },
  };
  const s = map[status];
  return {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 4,
    background: s.bg,
    color: s.color,
    fontSize: 11,
    fontWeight: 600,
  };
}

function statusLabel(status: Document['status']): string {
  const map: Record<Document['status'], string> = {
    done: 'concluído', processing: 'processando', pending: 'pendente', error: 'erro',
  };
  return map[status];
}

function typeBadge(type: Document['type']): React.ReactNode {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 7px',
        borderRadius: 4,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        color: 'var(--text-secondary)',
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
      }}
    >
      {type}
    </span>
  );
}

function Skeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {[80, 60, 70].map((w, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div
            style={{
              height: 12,
              width: `${w}%`,
              borderRadius: 4,
              background: 'var(--bg-elevated)',
              animation: 'pulse 1.4s ease-in-out infinite',
            }}
          />
          <div
            style={{
              height: 40,
              width: '100%',
              borderRadius: 4,
              background: 'var(--bg-elevated)',
              animation: 'pulse 1.4s ease-in-out infinite',
              animationDelay: `${i * 0.2}s`,
            }}
          />
        </div>
      ))}
    </div>
  );
}

interface Props {
  document: Document | null;
  onClose: () => void;
}

interface EntityPassage {
  entity: Entity;
  passage: string;
}

export function DocumentDetailModal({ document: doc, onClose }: Props) {
  const [entities, setEntities] = useState<EntityPassage[]>([]);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    if (!doc) return;
    setEntities([]);
    setLoading(true);
    api.documents.getEntities(doc.id)
      .then((res) => setEntities(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [doc?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      {doc && (
        <>
          <motion.div
            {...backdrop}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(4px)',
              zIndex: 60,
            }}
            onClick={onClose}
          />

          <motion.div
            {...modal}
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 600,
              maxWidth: 'calc(100vw - 32px)',
              height: '80vh',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              zIndex: 70,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 15,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    marginBottom: 6,
                  }}
                >
                  {doc.name}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {typeBadge(doc.type)}
                  <span style={statusStyle(doc.status)}>{statusLabel(doc.status)}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {new Date(doc.uploadedAt).toLocaleDateString('pt-BR')}
                  </span>
                  {doc.characterCount > 0 && (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {doc.characterCount.toLocaleString('pt-BR')} chars
                    </span>
                  )}
                </div>
                {doc.errorMessage && (
                  <p style={{ fontSize: 12, color: '#f87171', marginTop: 6 }}>{doc.errorMessage}</p>
                )}
              </div>
              <button
                onClick={onClose}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20, flexShrink: 0 }}
              >
                ×
              </button>
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
                Entidades extraídas
              </span>

              {loading ? (
                <Skeleton />
              ) : entities.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Nenhuma entidade extraída.</p>
              ) : (
                entities.map((ep, i) => {
                  const color = entityColor(ep.entity.type);
                  return (
                    <div
                      key={i}
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            padding: '2px 7px',
                            borderRadius: 4,
                            background: `${color}22`,
                            color,
                            fontSize: 10,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: 0.5,
                            flexShrink: 0,
                          }}
                        >
                          {ep.entity.type}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                          {ep.entity.name}
                        </span>
                      </div>
                      {ep.passage && (
                        <div
                          style={{
                            fontFamily: 'monospace, monospace',
                            fontSize: 11,
                            lineHeight: 1.5,
                            color: 'var(--text-secondary)',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border)',
                            borderRadius: 4,
                            padding: '8px 10px',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          {ep.passage}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
