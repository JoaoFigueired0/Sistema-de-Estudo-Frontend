import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react';
import { entityColor } from '../../lib/graphTransform';
import type { RelationEdgeType } from '../../lib/graphTransform';

const LEVEL_OPACITY: Record<string, number> = {
  strong:  0.80,
  medium:  0.42,
  weak:    0.18,
  neutral: 0.07,
};

// Rótulos legíveis para os tipos de aresta (inclui tipos teológicos)
const EDGE_TYPE_LABELS: Record<string, string> = {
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
  compartilha_tema:     'comp. tema',
  compartilha_conceito: 'comp. conceito',
  ocorreu_em:           'ocorreu em',
  associado_a:          'associado a',
  possui_origem_em:     'origem em',
  etymology:            'etimologia',
  occurrence:           'ocorrência',
  cross_reference:      'ref. cruzada',
  typology:             'tipologia',
  fulfillment:          'cumprimento',
  parallel:             'paralelo',
  semantic_domain:      'campo semântico',
  definition:           'definição',
  part_of:              'parte de',
  associated_with:      'associado a',
};

export const RelationEdge = memo(function RelationEdge({
  sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition,
  data, selected,
}: EdgeProps<RelationEdgeType>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
  });

  const edge    = data?.edge;
  const level   = edge?.level   ?? 'medium';
  const opacity = LEVEL_OPACITY[level] ?? 0.42;
  const strength = edge?.strength ?? 0.5;
  const strokeW  = Math.max(0.5, strength * 3);

  // Aresta herda a cor do nó de origem com 50% de opacidade (spec 10.2)
  const sourceType = data?.sourceEntityType ?? 'concept';
  const baseColor  = entityColor(sourceType);

  // Arestas fracas/neutras ficam tracejadas
  const dashed = (level === 'weak' || level === 'neutral') ? '5 4' : undefined;

  const strokeColor = selected
    ? baseColor
    : `${baseColor}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`;

  const rawType = edge?.type ?? '';
  // Strip the prefix like "[pai_de] " that extractionPipeline adds for fallback types
  const bracketMatch = rawType.match(/^\[([^\]]+)\]/);
  const semanticType = bracketMatch ? bracketMatch[1] : rawType;
  const typeLabel = EDGE_TYPE_LABELS[semanticType] ?? semanticType;

  return (
    <>
      <BaseEdge
        path={edgePath}
        style={{
          stroke: strokeColor,
          strokeWidth: selected ? strokeW + 1.5 : strokeW,
          strokeDasharray: dashed,
          transition: 'stroke 0.15s',
        }}
      />

      {selected && edge && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'none',
              background: '#1c1c26',
              border: `1px solid ${baseColor}55`,
              borderRadius: 4,
              padding: '2px 7px',
              fontSize: 10,
              fontWeight: 600,
              color: baseColor,
              letterSpacing: 0.4,
              textTransform: 'lowercase',
              whiteSpace: 'nowrap',
            }}
          >
            {typeLabel}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
});
