import { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../../lib/store';

const TYPE_COLOR: Record<string, string> = {
  semantic:             '#4ecdc4',
  causal:               '#a78bfa',
  temporal:             '#ffe66d',
  source:               '#6b7280',
  pai_de:               '#D85A30',
  filho_de:             '#D85A30',
  menciona:             '#4ecdc4',
  cita:                 '#4ecdc4',
  relacionado_a:        '#4ecdc4',
  complementa:          '#4ecdc4',
  expande:              '#4ecdc4',
  contradiz:            '#ef4444',
  deriva_de:            '#a78bfa',
  compartilha_tema:     '#639922',
  compartilha_conceito: '#639922',
  ocorreu_em:           '#ffe66d',
  associado_a:          '#4ecdc4',
};

const TYPE_LABEL: Record<string, string> = {
  semantic:             'semântico',
  causal:               'causal',
  temporal:             'temporal',
  source:               'origem',
  pai_de:               'pai de',
  filho_de:             'filho de',
  menciona:             'menciona',
  cita:                 'cita',
  relacionado_a:        'relacionado a',
  complementa:          'complementa',
  expande:              'expande',
  contradiz:            'contradiz',
  deriva_de:            'deriva de',
  compartilha_tema:     'compartilha tema',
  compartilha_conceito: 'compartilha conceito',
  ocorreu_em:           'ocorreu em',
  associado_a:          'associado a',
  possui_origem_em:     'origem em',
  etymology:            'etimologia',
  cross_reference:      'referência cruzada',
  typology:             'tipologia',
  fulfillment:          'cumprimento',
  parallel:             'paralelo',
  semantic_domain:      'campo semântico',
  definition:           'definição',
  part_of:              'parte de',
  associated_with:      'associado a',
};

export function EdgeInspector() {
  const { selectedEdgeId, graphData, setSelectedEdgeId } = useStore();

  const edge   = graphData?.edges.find((e) => e.id === selectedEdgeId) ?? null;
  const fromEn = graphData?.entities.find((e) => e.id === edge?.from);
  const toEn   = graphData?.entities.find((e) => e.id === edge?.to);

  const close = useCallback(() => setSelectedEdgeId(null), [setSelectedEdgeId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const LEVEL_LABEL: Record<string, string> = {
    strong: 'forte', medium: 'médio', weak: 'fraco', neutral: 'neutro',
  };

  const pct           = edge ? Math.round(edge.strength * 100) : 0;
  const rawType       = edge?.type ?? '';
  // Extrai tipo semântico real (arestas de fallback têm prefixo "[pai_de] ...")
  const bracketMatch  = edge?.explanation?.match(/^\[([^\]]+)\]/);
  const semanticType  = bracketMatch ? bracketMatch[1] : rawType;
  const typeLabel     = TYPE_LABEL[semanticType] ?? semanticType;
  const color         = TYPE_COLOR[semanticType] ?? TYPE_COLOR[rawType] ?? '#6b7280';
  const levelLabel    = LEVEL_LABEL[edge?.level ?? ''] ?? edge?.level ?? '';
  // Remove o prefixo [tipo] da explicação para não repetir a informação
  const explanation   = (edge?.explanation ?? '').replace(/^\[[^\]]+\]\s*/, '');

  return (
    <AnimatePresence>
      {edge && (
        <motion.div
          initial={{ y: 20, opacity: 0, scale: 0.97 }}
          animate={{ y: 0,  opacity: 1, scale: 1 }}
          exit={{ y: 20,    opacity: 0, scale: 0.97 }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          style={{
            position: 'absolute',
            bottom: 70, left: '50%',
            transform: 'translateX(-50%)',
            width: 380, maxWidth: 'calc(100vw - 24px)',
            background: 'var(--bg-elevated)',
            border: `1px solid ${color}55`,
            borderRadius: 12, padding: '16px 18px',
            zIndex: 10,
            boxShadow: `var(--shadow-lg), 0 0 0 1px ${color}20`,
          }}
        >
          {/* Title row */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: 14, fontWeight: 600, color: 'var(--text-primary)',
                display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
              }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 140 }}>
                  {fromEn?.name ?? edge.from}
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round">
                  <line x1="5" y1="12" x2="19" y2="12"/>
                  <polyline points="12 5 19 12 12 19"/>
                </svg>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 140 }}>
                  {toEn?.name ?? edge.to}
                </span>
              </div>
              <span style={{
                display: 'inline-block', padding: '2px 9px', borderRadius: 5,
                background: `${color}20`, border: `1px solid ${color}40`,
                color, fontSize: 10, fontWeight: 700,
                letterSpacing: 0.4, width: 'fit-content',
              }}>
                {typeLabel}
              </span>
            </div>
            <button
              onClick={close}
              style={{
                background: 'var(--bg-surface)', border: '1px solid var(--border)',
                borderRadius: 6, color: 'var(--text-muted)', cursor: 'pointer',
                width: 28, height: 28, display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: 16, flexShrink: 0, marginLeft: 10,
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)' }}
            >
              ×
            </button>
          </div>

          {/* Strength bar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{
                fontSize: 10, color: 'var(--text-muted)',
                textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700,
              }}>
                Força da relação
              </span>
              <span style={{
                fontSize: 12, fontWeight: 700, color,
                background: `${color}18`, border: `1px solid ${color}40`,
                padding: '1px 8px', borderRadius: 4,
              }}>
                {levelLabel} · {pct}%
              </span>
            </div>
            <div style={{ height: 5, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                style={{ height: '100%', borderRadius: 3, background: color }}
              />
            </div>
          </div>

          {/* Explanation */}
          {explanation && (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {explanation}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
