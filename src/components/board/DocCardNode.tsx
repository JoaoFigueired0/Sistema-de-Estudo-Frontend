import { useState } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { MODALITY_COLORS, type SavedDoc } from '../../lib/editorDocs'

export interface DocCardData extends Record<string, unknown> {
  doc: SavedDoc
  isSelected: boolean
  isDimmed: boolean
  connectMode: boolean
}

export function DocCardNode({ data }: NodeProps) {
  const { doc, isSelected, isDimmed, connectMode } = data as DocCardData
  const [hover, setHover] = useState(false)
  const mc = doc.modality ? MODALITY_COLORS[doc.modality] : null

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 188,
        padding: '11px 13px 10px',
        paddingLeft: 15,                // compensate for accent border
        background: isSelected ? '#171724' : 'var(--bg-elevated)',
        border: `1px solid ${isSelected ? mc?.color ?? '#00e5ff' : hover ? '#4a4a6a' : 'var(--border)'}`,
        borderLeft: `3px solid ${mc?.color ?? 'var(--border)'}`,
        borderRadius: 10,
        boxShadow: isSelected
          ? `0 0 0 2px ${mc?.color ?? '#00e5ff'}33, 0 6px 24px ${mc?.color ?? '#00e5ff'}18`
          : hover
          ? '0 4px 16px rgba(0,0,0,0.5)'
          : '0 2px 8px rgba(0,0,0,0.4)',
        opacity: isDimmed ? 0.22 : 1,
        transition: 'opacity 0.25s ease, border-color 0.15s, box-shadow 0.15s',
        cursor: 'grab',
        position: 'relative',
        userSelect: 'none',
      }}
    >
      {/* ── Handles (connect mode) ───────────────────────── */}
      {connectMode && (
        <>
          <Handle type="target" position={Position.Left}
            style={{ width: 10, height: 10, background: mc?.color ?? '#888780', border: '2px solid #0a0a0f', left: -5 }} />
          <Handle type="source" position={Position.Right}
            style={{ width: 10, height: 10, background: mc?.color ?? '#888780', border: '2px solid #0a0a0f', right: -5 }} />
        </>
      )}

      {/* ── Title ────────────────────────────────────────── */}
      <div style={{
        fontSize: 12, fontWeight: 600, lineHeight: 1.35,
        color: isSelected ? '#e8e8f0' : '#c0c0d8',
        marginBottom: 9,
        display: '-webkit-box',
        WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}>
        {doc.title || <span style={{ fontStyle: 'italic', color: '#44445a' }}>Sem título</span>}
      </div>

      {/* ── Modality chip + date ─────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
        {mc && doc.modality ? (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '1px 7px', borderRadius: 10,
            fontSize: 9, fontWeight: 700, letterSpacing: 0.3,
            background: mc.bg, color: mc.color, border: `1px solid ${mc.border}`,
            whiteSpace: 'nowrap',
          }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: mc.color, flexShrink: 0 }} />
            {doc.modality}
          </span>
        ) : <span />}
        <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>
          {new Date(doc.savedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
        </span>
      </div>

      {/* ── Hover tooltip ────────────────────────────────── */}
      {hover && !isSelected && (
        <div style={{
          position: 'absolute', bottom: 'calc(100% + 8px)', left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          background: '#0d0d18',
          border: '1px solid var(--border)',
          borderRadius: 8, padding: '8px 11px',
          minWidth: 140, maxWidth: 220,
          boxShadow: '0 6px 20px rgba(0,0,0,0.75)',
          pointerEvents: 'none',
          whiteSpace: 'normal',
        }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#e8e8f0', lineHeight: 1.4, marginBottom: mc ? 4 : 0 }}>
            {doc.title || 'Sem título'}
          </div>
          {mc && doc.modality && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, fontWeight: 600, color: mc.color }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: mc.color }} />
              {doc.modality}
            </div>
          )}
          <div style={{
            position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)',
            width: 0, height: 0,
            borderLeft: '5px solid transparent', borderRight: '5px solid transparent',
            borderTop: '5px solid var(--border)',
          }}/>
        </div>
      )}
    </div>
  )
}
