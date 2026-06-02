import { useState } from 'react';
import { useStore } from '../../lib/store';

const LEVELS: { label: string; value: 'all' | 'weak' | 'medium' | 'strong'; color: string }[] = [
  { label: 'Todos',  value: 'all',    color: 'var(--accent)' },
  { label: 'Fraco',  value: 'weak',   color: '#6b7280' },
  { label: 'Médio',  value: 'medium', color: '#a78bfa' },
  { label: 'Forte',  value: 'strong', color: '#00e5ff' },
];

export function StrengthFilterBar() {
  const { strengthFilter, setStrengthFilter } = useStore();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div style={{
      flexShrink: 0,
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border)',
      borderRadius: 12, overflow: 'hidden',
      boxShadow: 'var(--shadow-md)',
      minWidth: 160,
    }}>
      {/* Header row */}
      <button
        onClick={() => setCollapsed((v) => !v)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          width: '100%', padding: '9px 12px',
          background: 'none', border: 'none', cursor: 'pointer',
          borderBottom: collapsed ? 'none' : '1px solid var(--border)',
        }}
      >
        <span style={{
          fontSize: 10, fontWeight: 700, color: 'var(--text-muted)',
          textTransform: 'uppercase', letterSpacing: 0.8, flex: 1, textAlign: 'left',
        }}>
          Força das arestas
        </span>
        {/* Active dot indicator */}
        {strengthFilter !== 'all' && (
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            background: LEVELS.find((l) => l.value === strengthFilter)?.color ?? 'var(--accent)',
            flexShrink: 0,
          }} />
        )}
        <svg
          width="10" height="10" viewBox="0 0 12 12" fill="none"
          style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }}
        >
          <path d="M2 4l4 4 4-4" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>

      {/* Options */}
      {!collapsed && (
        <div style={{ padding: '6px 8px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {LEVELS.map(({ label, value, color }) => {
            const active = strengthFilter === value;
            return (
              <button
                key={value}
                onClick={() => setStrengthFilter(value)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '6px 10px',
                  background: active ? `${color}18` : 'transparent',
                  border: active ? `1px solid ${color}55` : '1px solid transparent',
                  borderRadius: 8, cursor: 'pointer',
                  transition: 'all 0.12s', textAlign: 'left',
                }}
                onMouseEnter={(e) => {
                  if (!active) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)';
                }}
                onMouseLeave={(e) => {
                  if (!active) (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                }}
              >
                <svg width="22" height="8" style={{ flexShrink: 0 }}>
                  {value === 'all' && (
                    <line x1="1" y1="4" x2="21" y2="4"
                      stroke={active ? color : 'var(--text-muted)'}
                      strokeWidth="1.5" strokeLinecap="round"/>
                  )}
                  {value === 'weak' && (
                    <line x1="1" y1="4" x2="21" y2="4"
                      stroke={active ? color : 'var(--text-muted)'}
                      strokeWidth="1" strokeDasharray="3 3" strokeLinecap="round"/>
                  )}
                  {value === 'medium' && (
                    <line x1="1" y1="4" x2="21" y2="4"
                      stroke={active ? color : 'var(--text-muted)'}
                      strokeWidth="1.5" strokeDasharray="6 3" strokeLinecap="round"/>
                  )}
                  {value === 'strong' && (
                    <line x1="1" y1="4" x2="21" y2="4"
                      stroke={active ? color : 'var(--text-muted)'}
                      strokeWidth="2.5" strokeLinecap="round"/>
                  )}
                </svg>
                <span style={{
                  fontSize: 12, fontWeight: active ? 700 : 400,
                  color: active ? color : 'var(--text-secondary)',
                  transition: 'color 0.12s',
                }}>
                  {label}
                </span>
              </button>
            );
          })}

          {strengthFilter !== 'all' && (
            <div style={{
              fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.5,
              borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 8, paddingLeft: 4,
            }}>
              Clique num nó para ver conexões
            </div>
          )}
        </div>
      )}
    </div>
  );
}
