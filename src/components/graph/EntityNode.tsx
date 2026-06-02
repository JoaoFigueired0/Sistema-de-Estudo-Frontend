import { memo } from 'react';
import { motion } from 'framer-motion';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { entityTypeMeta, type EntityNodeType } from '../../lib/graphTransform';

export const EntityNode = memo(function EntityNode({
  data,
  selected,
}: NodeProps<EntityNodeType>) {
  const { entity, hasEdges, isDimmed } = data;
  const meta = entityTypeMeta(entity.type);
  const color = meta.color;

  // Ambiguous: entity has resolution_confidence < 0.85 OR explicit attribute
  const isAmbiguous =
    (entity.attributes?.ambiguous === true) ||
    (typeof entity.attributes?.resolution_confidence === 'number' &&
      (entity.attributes.resolution_confidence as number) < 0.85);

  const connectionCount = data.connectionCount ?? 0;
  const size = Math.min(72, 36 + connectionCount * 5);
  const fontSize = Math.max(10, Math.min(15, size * 0.27));
  const isHub = connectionCount >= 4;

  // Ambiguous: desaturate fill, dashed border
  const fillBg = isAmbiguous ? `${color}14` : `${color}22`;
  const borderStyle = isAmbiguous ? '2px dashed' : '2px solid';
  const borderColor = selected ? color : isAmbiguous ? `${color}66` : `${color}88`;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 5,
        opacity: isDimmed ? 0.2 : hasEdges ? 1 : 0.55,
        transition: 'opacity 0.2s ease',
        userSelect: 'none',
      }}
    >
      <Handle type="target" position={Position.Top}    style={{ opacity: 0 }} />
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />

      {/* Type badge above node */}
      <span
        style={{
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: 0.6,
          textTransform: 'uppercase',
          color: `${color}bb`,
          lineHeight: 1,
          marginBottom: -2,
        }}
      >
        {meta.label}
      </span>

      {/* Node circle */}
      <div style={{ position: 'relative', width: size, height: size }}>
        {isHub && (
          <motion.div
            animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0, 0.4] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute', width: size, height: size,
              borderRadius: '50%', border: `2px solid ${color}`,
              top: 0, left: 0, pointerEvents: 'none',
            }}
          />
        )}

        <div
          style={{
            width: size, height: size,
            borderRadius: '50%',
            background: fillBg,
            border: `${borderStyle} ${borderColor}`,
            boxShadow: selected
              ? `0 0 0 3px ${color}44, 0 0 18px ${color}66`
              : `0 0 8px ${color}33`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize, fontWeight: 700, color,
            transition: 'box-shadow 0.15s, border-color 0.15s',
            letterSpacing: 0.5,
          }}
          title={isAmbiguous ? `Resolução ambígua — ${entity.attributes?.context_note ?? 'múltiplos candidatos'}` : undefined}
        >
          {meta.shortLabel}
        </div>

        {/* Ambiguous indicator dot */}
        {isAmbiguous && (
          <div
            style={{
              position: 'absolute', bottom: -2, right: -2,
              width: 10, height: 10, borderRadius: '50%',
              background: '#f59e0b',
              border: '1.5px solid #0f0f1a',
            }}
            title="Resolução ambígua"
          />
        )}
      </div>

      {/* Entity name */}
      <span
        style={{
          fontSize: 11,
          fontWeight: selected ? 600 : 500,
          color: selected ? '#ffffff' : '#8888a0',
          textAlign: 'center',
          maxWidth: 100,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          lineHeight: 1.2,
          transition: 'color 0.15s',
        }}
        title={entity.name}
      >
        {entity.name}
      </span>
    </div>
  );
});
