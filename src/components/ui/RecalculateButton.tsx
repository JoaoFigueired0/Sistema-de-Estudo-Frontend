import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, type RecalculateDiff } from '../../lib/api';
import { useStore } from '../../lib/store';
import { useGraph } from '../../hooks/useGraph';

export function RecalculateButton() {
  const { activeContextId, recalculating, setRecalculating, setError } = useStore();
  const { refreshGraph } = useGraph();

  const [diff, setDiff] = useState<RecalculateDiff | null>(null);

  const run = useCallback(async () => {
    if (!activeContextId || recalculating) return;
    setRecalculating(true);
    setDiff(null);
    try {
      const result = await api.contexts.recalculate(activeContextId);
      setDiff(result);
      await refreshGraph();
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setRecalculating(false);
    }
  }, [activeContextId, recalculating, refreshGraph, setRecalculating, setError]);

  if (!activeContextId) return null;

  return (
    <div style={{
      position: 'absolute', bottom: 70, left: 16, zIndex: 10,
      display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start',
    }}>
      {/* Diff result card */}
      <AnimatePresence>
        {diff && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            style={{
              padding: '12px 14px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              fontSize: 12,
              display: 'flex', flexDirection: 'column', gap: 6,
              minWidth: 170,
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4,
            }}>
              <span style={{
                width: 18, height: 18, borderRadius: '50%',
                background: '#22c55e20', border: '1px solid #22c55e40',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </span>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                Recalculado
              </span>
            </div>
            <DiffRow label="Adicionadas" count={diff.added.length}   color="#22c55e" />
            <DiffRow label="Atualizadas" count={diff.updated.length} color="#eab308" />
            <DiffRow label="Removidas"   count={diff.removed.length} color="#ef4444" />
            <button
              onClick={() => setDiff(null)}
              style={{
                marginTop: 4, background: 'none', border: 'none',
                color: 'var(--text-muted)', cursor: 'pointer',
                fontSize: 11, textAlign: 'left', padding: 0,
                transition: 'color 0.12s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)' }}
            >
              Fechar
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Button */}
      <button
        onClick={run}
        disabled={recalculating}
        title="Recalcular arestas do contexto ativo"
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '8px 14px',
          background: recalculating ? 'var(--bg-elevated)' : 'var(--bg-surface)',
          border: `1px solid ${recalculating ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 9,
          color: recalculating ? 'var(--accent)' : 'var(--text-secondary)',
          fontSize: 12, fontWeight: 600,
          cursor: recalculating ? 'not-allowed' : 'pointer',
          transition: 'all 0.15s',
          boxShadow: 'var(--shadow-sm)',
        }}
        onMouseEnter={(e) => {
          if (!recalculating) {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-hover)';
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)';
          }
        }}
        onMouseLeave={(e) => {
          if (!recalculating) {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)';
          }
        }}
      >
        <svg
          width="14" height="14" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          style={recalculating ? { animation: 'spin 1s linear infinite' } : undefined}
        >
          <path d="M21 2v6h-6" />
          <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
          <path d="M3 22v-6h6" />
          <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
        </svg>
        {recalculating ? 'Recalculando...' : 'Recalcular'}
      </button>
    </div>
  );
}

function DiffRow({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{label}</span>
      <span style={{
        fontWeight: 700, fontSize: 12,
        color: count > 0 ? color : 'var(--text-muted)',
        background: count > 0 ? `${color}18` : 'transparent',
        padding: '0px 6px', borderRadius: 4, minWidth: 20, textAlign: 'center',
      }}>
        {count}
      </span>
    </div>
  );
}
