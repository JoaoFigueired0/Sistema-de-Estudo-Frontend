import { useState, useRef, useEffect } from 'react';
import { useStore } from '../../lib/store';
import { entityColor } from '../../lib/graphTransform';

export function EntitySearchBar() {
  const { graphData, setSelectedNodeId } = useStore();

  const [query,    setQuery]    = useState('');
  const [focused,  setFocused]  = useState(false);
  const [open,     setOpen]     = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const entities = graphData?.entities ?? [];

  const filtered = query.trim()
    ? entities
        .filter((e) => e.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 6)
    : [];

  useEffect(() => {
    setOpen(filtered.length > 0 && query.trim().length > 0);
  }, [filtered.length, query]);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  };

  const handleSelect = (id: string) => {
    setSelectedNodeId(id);
    setQuery('');
    setOpen(false);
  };

  if (entities.length === 0) return null;

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative', width: 220, flexShrink: 0 }}
    >
      <div style={{ position: 'relative' }}>
        {/* Lupa */}
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={handleKeyDown}
          placeholder="Buscar entidade..."
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '7px 32px 7px 34px',
            background: 'var(--bg-elevated)',
            border: `1px solid ${focused ? 'var(--accent)' : 'var(--border)'}`,
            borderRadius: 8,
            color: 'var(--text-primary)',
            fontSize: 13,
            outline: 'none',
            transition: 'border-color 0.15s',
          }}
        />

        {/* Botão limpar */}
        {query && (
          <button
            onMouseDown={(e) => { e.preventDefault(); setQuery(''); setOpen(false); }}
            style={{
              position: 'absolute',
              right: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: 16,
              lineHeight: 1,
              padding: 0,
            }}
          >
            ×
          </button>
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            width: '100%',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            zIndex: 10,
          }}
        >
          {filtered.map((entity) => (
            <EntityItem
              key={entity.id}
              name={entity.name}
              type={entity.type}
              onSelect={() => handleSelect(entity.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function EntityItem({
  name,
  type,
  onSelect,
}: {
  name: string;
  type: string;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseDown={(e) => { e.preventDefault(); onSelect(); }}
      style={{
        padding: '8px 12px',
        fontSize: 13,
        cursor: 'pointer',
        background: hovered ? 'var(--bg-surface)' : 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
      }}
    >
      <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {name}
      </span>
      <span
        style={{
          flexShrink: 0,
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          color: entityColor(type),
          background: `${entityColor(type)}22`,
          border: `1px solid ${entityColor(type)}44`,
          borderRadius: 4,
          padding: '1px 6px',
        }}
      >
        {type}
      </span>
    </div>
  );
}
