import { useState } from 'react';
import { LEGEND_TYPES } from '../../lib/graphTransform';

/**
 * Legenda fixa do grafo. Exibe todos os tipos de nó com suas cores canônicas.
 * Visível por padrão conforme spec 10.3 — pode ser colapsada mas não ocultada.
 */
export function GraphLegend() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 52,   // acima do Controls (bottom: 12)
        left: 12,
        zIndex: 10,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        overflow: 'hidden',
        boxShadow: 'var(--shadow-sm)',
        minWidth: 168,
        transition: 'all 0.15s',
      }}
    >
      {/* Header */}
      <button
        onClick={() => setCollapsed((v) => !v)}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          width: '100%',
          padding: '8px 12px',
          background: 'none', border: 'none',
          cursor: 'pointer',
          borderBottom: collapsed ? 'none' : '1px solid var(--border)',
        }}
      >
        <span style={{
          fontSize: 10, fontWeight: 700, letterSpacing: 0.6,
          textTransform: 'uppercase', color: 'var(--text-muted)',
        }}>
          Tipos de nó
        </span>
        <svg
          width="10" height="10" viewBox="0 0 24 24"
          fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round"
          style={{
            transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.15s',
            flexShrink: 0,
          }}
        >
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>

      {/* Items */}
      {!collapsed && (
        <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {LEGEND_TYPES.map(({ type, color, label }) => (
            <div
              key={type}
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              {/* Color swatch */}
              <div
                style={{
                  width: 28, height: 28,
                  borderRadius: '50%',
                  background: `${color}40`,
                  border: `2px solid ${color}`,
                  flexShrink: 0,
                }}
              />

              {/* Type label */}
              <span style={{
                fontSize: 11, color: 'var(--text-secondary)',
                whiteSpace: 'nowrap',
              }}>
                {label}
              </span>
            </div>
          ))}

          {/* Ambiguous indicator */}
          <div
            style={{
              marginTop: 4, paddingTop: 6,
              borderTop: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            <div style={{
              width: 28, height: 28,
              borderRadius: '50%',
              background: '#f59e0b40',
              border: '2px dashed #f59e0b',
              flexShrink: 0,
            }} />
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic' }}>
              Resolução ambígua
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
