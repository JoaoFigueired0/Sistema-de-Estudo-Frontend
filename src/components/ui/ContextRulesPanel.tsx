import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useActiveContext } from '../../hooks/useActiveContext';
import { useStore } from '../../lib/store';

interface Props {
  open: boolean;
  onClose: () => void;
}

type EdgeType = 'semantic' | 'causal' | 'temporal';
const ALL_EDGE_TYPES: EdgeType[] = ['semantic', 'causal', 'temporal'];

const LABEL: Record<EdgeType, string> = {
  semantic: 'Semântica',
  causal: 'Causal',
  temporal: 'Temporal',
};

export function ContextRulesPanel({ open, onClose }: Props) {
  const { activeContext, updateContext } = useActiveContext();
  const { activeContextId, setGraphData, setGraphLoading, setError } = useStore();

  const [name, setName]               = useState('');
  const [description, setDescription] = useState('');
  const [minStrength, setMinStrength] = useState(0);
  const [maxNodes, setMaxNodes]       = useState<string>('');
  const [edgeTypes, setEdgeTypes]     = useState<EdgeType[]>([]);
  const [saving, setSaving]           = useState(false);

  useEffect(() => {
    if (!activeContext) return;
    setName(activeContext.name);
    setDescription(activeContext.description ?? '');
    setMinStrength(activeContext.rules?.minStrength ?? 0);
    setMaxNodes(activeContext.rules?.maxNodes != null ? String(activeContext.rules.maxNodes) : '');
    setEdgeTypes(activeContext.rules?.edgeTypes ?? []);
  }, [activeContext]);

  if (!activeContext) return null;

  const toggleEdgeType = (t: EdgeType) => {
    setEdgeTypes((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t],
    );
  };

  const handleSave = async () => {
    if (!activeContextId) return;
    setSaving(true);
    try {
      await updateContext(activeContextId, {
        name: name.trim() || undefined,
        description: description.trim() || undefined,
        rules: {
          minStrength,
          maxNodes: maxNodes !== '' ? Number(maxNodes) : undefined,
          edgeTypes: edgeTypes.length > 0 ? edgeTypes : undefined,
        },
      });
      setGraphLoading(true);
      const { api } = await import('../../lib/api');
      const graph = await api.graph.get(activeContextId);
      setGraphData(graph);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setGraphLoading(false);
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px 10px',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: 6,
    color: 'var(--text-primary)',
    fontSize: 13,
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 5,
    display: 'block',
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 40,
            }}
          />

          <motion.aside
            key="panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              bottom: 0,
              width: 320,
              background: 'var(--bg-surface)',
              borderLeft: '1px solid var(--border)',
              zIndex: 41,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 16px',
                borderBottom: '1px solid var(--border)',
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                Regras do contexto
              </span>
              <button
                onClick={onClose}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: 20,
                  lineHeight: 1,
                  padding: 2,
                }}
              >
                ×
              </button>
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Nome */}
              <div>
                <label style={labelStyle}>Nome</label>
                <input
                  style={inputStyle}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome do contexto"
                />
              </div>

              {/* Descrição */}
              <div>
                <label style={labelStyle}>Descrição</label>
                <textarea
                  style={{ ...inputStyle, resize: 'vertical', minHeight: 72 }}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descrição opcional"
                />
              </div>

              {/* Força mínima */}
              <div>
                <label style={labelStyle}>
                  Força mínima das conexões —{' '}
                  <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
                    {minStrength.toFixed(1)}
                  </span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={minStrength}
                  onChange={(e) => setMinStrength(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>0.0</span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>1.0</span>
                </div>
              </div>

              {/* Tipos de edge */}
              <div>
                <label style={labelStyle}>Tipos de conexão (vazio = todos)</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {ALL_EDGE_TYPES.map((t) => (
                    <label
                      key={t}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        cursor: 'pointer',
                        fontSize: 13,
                        color: 'var(--text-primary)',
                        userSelect: 'none',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={edgeTypes.includes(t)}
                        onChange={() => toggleEdgeType(t)}
                        style={{ accentColor: 'var(--accent)', width: 15, height: 15, cursor: 'pointer' }}
                      />
                      {LABEL[t]}
                    </label>
                  ))}
                </div>
              </div>

              {/* Máximo de nós */}
              <div>
                <label style={labelStyle}>Máximo de nós (opcional)</label>
                <input
                  type="number"
                  min={1}
                  style={inputStyle}
                  value={maxNodes}
                  onChange={(e) => setMaxNodes(e.target.value)}
                  placeholder="Sem limite"
                />
              </div>
            </div>

            {/* Footer */}
            <div
              style={{
                padding: '12px 16px',
                borderTop: '1px solid var(--border)',
                flexShrink: 0,
              }}
            >
              <button
                onClick={handleSave}
                disabled={saving}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: saving ? 'var(--bg-elevated)' : 'var(--accent)',
                  border: 'none',
                  borderRadius: 8,
                  color: saving ? 'var(--text-muted)' : '#000',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: saving ? 'not-allowed' : 'pointer',
                  transition: 'background 0.15s',
                }}
              >
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
