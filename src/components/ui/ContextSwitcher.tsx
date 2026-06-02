import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useActiveContext } from '../../hooks/useActiveContext';
import { useStore } from '../../lib/store';

export function ContextSwitcher() {
  const { contexts, activeContextId, activeContext, activateContext, createContext, deleteContext } =
    useActiveContext();
  const { graphData } = useStore();
  const [open, setOpen]       = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const entityCount = graphData?.entities.length ?? 0;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    await createContext(newName.trim());
    setNewName('');
    setCreating(false);
  };

  return (
    <div ref={ref} style={{ position: 'relative', minWidth: 220 }}>
      {/* Trigger */}
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '7px 12px',
          background: 'var(--bg-elevated)',
          border: `1px solid ${open ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 8,
          cursor: 'pointer',
          color: 'var(--text-primary)',
          width: '100%',
          transition: 'border-color 0.15s',
        }}
      >
        {activeContext ? (
          <>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--accent)',
                flexShrink: 0,
                boxShadow: '0 0 6px var(--accent)',
              }}
            />
            <span style={{ flex: 1, fontSize: 13, fontWeight: 600, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeContext.name}
            </span>
            <span
              style={{
                padding: '1px 7px',
                background: 'var(--accent-dim)',
                color: 'var(--accent)',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              {entityCount}
            </span>
          </>
        ) : (
          <span style={{ fontSize: 13, color: 'var(--text-muted)', flex: 1, textAlign: 'left' }}>
            Selecionar contexto
          </span>
        )}
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }}
        >
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.12 }}
            style={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              left: 0,
              right: 0,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              overflow: 'hidden',
              zIndex: 50,
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
              minWidth: 260,
            }}
          >
            {/* Context list */}
            <div style={{ maxHeight: 260, overflowY: 'auto' }}>
              {contexts.length === 0 ? (
                <p style={{ padding: '12px 14px', fontSize: 12, color: 'var(--text-muted)' }}>
                  Nenhum contexto criado
                </p>
              ) : (
                contexts.map((ctx) => {
                  const active = ctx.id === activeContextId;
                  return (
                    <div
                      key={ctx.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '9px 14px',
                        cursor: 'pointer',
                        background: active ? 'var(--accent-dim)' : 'transparent',
                        borderLeft: `2px solid ${active ? 'var(--accent)' : 'transparent'}`,
                        transition: 'background 0.1s',
                      }}
                      onClick={() => { activateContext(ctx.id); setOpen(false); }}
                    >
                      <span style={{ flex: 1, fontSize: 13, color: active ? 'var(--accent)' : 'var(--text-primary)', fontWeight: active ? 600 : 400 }}>
                        {ctx.name}
                      </span>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteContext(ctx.id); }}
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: 2 }}
                        title="Excluir contexto"
                      >
                        ×
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Create new */}
            <div
              style={{
                padding: '10px 14px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                gap: 8,
              }}
            >
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                placeholder="Novo contexto..."
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  outline: 'none',
                }}
              />
              <button
                onClick={handleCreate}
                disabled={creating || !newName.trim()}
                style={{
                  padding: '6px 12px',
                  background: 'var(--accent)',
                  border: 'none',
                  borderRadius: 6,
                  color: '#000',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: creating || !newName.trim() ? 'not-allowed' : 'pointer',
                  opacity: creating || !newName.trim() ? 0.5 : 1,
                }}
              >
                +
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
