import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReactFlow } from '@xyflow/react';
import { useStore } from '../../lib/store';
import { api } from '../../lib/api';
import { entityColor, entityTypeMeta } from '../../lib/graphTransform';
import { RichNoteEditor } from '../ui/RichNoteEditor';
import { useGraph } from '../../hooks/useGraph';
import type { ApiEdge } from '../../lib/api';
import { SemanticAnalysisPanel } from './SemanticAnalysisPanel';

function useMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768)
  useEffect(() => {
    const h = () => setMobile(window.innerWidth < 768)
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])
  return mobile
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <span style={{
        fontSize: 9, color: 'var(--text-muted)',
        textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: 700,
      }}>
        {label}
      </span>
      <span style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.4, wordBreak: 'break-word' }}>
        {value}
      </span>
    </div>
  );
}

// ── Seção lexical para palavra_original ──────────────────────────────────────

interface LexicalSectionProps {
  attributes: Record<string, unknown>;
}

function LexicalSection({ attributes: a }: LexicalSectionProps) {
  const meanings: string[] = Array.isArray(a.meanings)
    ? (a.meanings as unknown[]).map(String)
    : typeof a.meanings === 'string'
      ? [a.meanings as string]
      : [];

  const LANG_LABEL: Record<string, string> = {
    hebraico: 'Hebraico Bíblico',
    aramaico:  'Aramaico Bíblico',
    grego:     'Grego Koiné',
  };

  const str = (v: unknown) => String(v ?? '');
  const has = (v: unknown): boolean => v !== undefined && v !== null && v !== '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={{
        fontSize: 9, color: 'var(--text-muted)',
        textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: 700,
      }}>
        Análise Lexical
      </span>

      <div style={{
        background: 'var(--bg-elevated)', border: '1px solid var(--border)',
        borderRadius: 8, padding: '12px 14px',
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        {/* Script + transliteration em destaque */}
        {(has(a.original_script) || has(a.transliteration)) && (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            {has(a.original_script) && (
              <span style={{
                fontSize: 22, fontWeight: 700, color: 'var(--accent)',
                fontFamily: 'serif', lineHeight: 1.2,
              }}>
                {str(a.original_script)}
              </span>
            )}
            {has(a.transliteration) && (
              <span style={{
                fontSize: 14, color: 'var(--text-secondary)',
                fontStyle: 'italic', fontFamily: 'serif',
              }}>
                {str(a.transliteration)}
              </span>
            )}
            {has(a.strong_number) && (
              <span style={{
                fontSize: 10, fontWeight: 700,
                padding: '1px 7px', borderRadius: 4,
                background: 'var(--accent-subtle)', border: '1px solid var(--accent-dim)',
                color: 'var(--accent)', marginLeft: 'auto', flexShrink: 0,
              }}>
                {str(a.strong_number)}
              </span>
            )}
          </div>
        )}

        {/* Idioma */}
        {has(a.language) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>
              Idioma
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {LANG_LABEL[str(a.language)] ?? str(a.language)}
            </span>
          </div>
        )}

        {/* Significados possíveis — sem assumir interpretação única */}
        {meanings.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>
              Significados possíveis
            </span>
            <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {meanings.map((m, i) => (
                <li key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--accent)', marginTop: 3, flexShrink: 0 }}>
                    {i + 1}.
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    {m}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Campos de texto livres */}
        {(
          [
            { key: 'usage_in_corpus',   label: 'Uso no corpus bíblico' },
            { key: 'cultural_context',  label: 'Contexto histórico e cultural' },
            { key: 'theological_notes', label: 'Notas teológicas' },
          ] as const
        ).map(({ key, label }) =>
          has(a[key]) ? (
            <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>
                {label}
              </span>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {str(a[key])}
              </p>
            </div>
          ) : null
        )}
      </div>
    </div>
  );
}

// ── Resumo linguístico para referencia_biblica ────────────────────────────────

interface LinguisticSummaryProps {
  connectedEntities: Array<{ id: string; name: string; type: string; attributes: Record<string, unknown> }>;
}

function LinguisticSummary({ connectedEntities }: LinguisticSummaryProps) {
  const palavras = connectedEntities.filter((e) => e.type === 'palavra_original');
  if (palavras.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={{
        fontSize: 9, color: 'var(--text-muted)',
        textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: 700,
      }}>
        Análise Linguística da Passagem
      </span>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {palavras.map((palavra) => {
          const a = palavra.attributes;
          const meanings: string[] = Array.isArray(a.meanings)
            ? (a.meanings as unknown[]).slice(0, 2).map(String)
            : [];
          const LANG_ABBR: Record<string, string> = { hebraico: 'HEB', aramaico: 'ARAM', grego: 'GRC' };

          const s = (v: unknown) => String(v ?? '');
          const h = (v: unknown): boolean => v !== undefined && v !== null && v !== '';

          return (
            <div key={palavra.id} style={{
              background: 'var(--bg-elevated)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '10px 12px',
              display: 'flex', flexDirection: 'column', gap: 8,
            }}>
              {/* Palavra + Strong */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {h(a.original_script) && (
                  <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent)', fontFamily: 'serif' }}>
                    {s(a.original_script)}
                  </span>
                )}
                {h(a.transliteration) && (
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                    {s(a.transliteration)}
                  </span>
                )}
                <div style={{ display: 'flex', gap: 6, marginLeft: 'auto', flexShrink: 0 }}>
                  {h(a.language) && (
                    <span style={{
                      fontSize: 9, fontWeight: 700,
                      padding: '1px 6px', borderRadius: 4,
                      background: 'var(--bg-surface)', border: '1px solid var(--border)',
                      color: 'var(--text-muted)',
                    }}>
                      {LANG_ABBR[s(a.language)] ?? s(a.language).toUpperCase()}
                    </span>
                  )}
                  {h(a.strong_number) && (
                    <span style={{
                      fontSize: 9, fontWeight: 700,
                      padding: '1px 6px', borderRadius: 4,
                      background: 'var(--accent-subtle)', border: '1px solid var(--accent-dim)',
                      color: 'var(--accent)',
                    }}>
                      {s(a.strong_number)}
                    </span>
                  )}
                </div>
              </div>

              {/* Significados resumidos (máx 2) */}
              {meanings.length > 0 && (
                <div>
                  <span style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>
                    Significados
                  </span>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    {meanings.join(' · ')}
                  </p>
                </div>
              )}

              {/* Nota teológica se existir */}
              {h(a.theological_notes) && (
                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5, fontStyle: 'italic' }}>
                  {s(a.theological_notes)}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const LEVEL_META: Record<string, { label: string; color: string }> = {
  strong:  { label: 'Forte',  color: '#22c55e' },
  medium:  { label: 'Médio',  color: '#eab308' },
  weak:    { label: 'Fraco',  color: '#6b7280' },
  neutral: { label: 'Neutro', color: '#44445a' },
};

/** Extrai o tipo semântico real da aresta.
 *  O pipeline guarda tipos novos como prefixo na explanation: "[pai_de] ..."
 *  Caso contrário usa edge.type diretamente.
 */
function semanticEdgeType(edge: ApiEdge): string {
  const match = edge.explanation?.match(/^\[([^\]]+)\]/);
  return match ? match[1] : edge.type;
}

// ── ConnectionItem ────────────────────────────────────────────────────────────

interface ConnectionItemProps {
  edge: ApiEdge;
  currentEntityId: string;
  entities: Array<{ id: string; name: string; type: string }>;
  onNavigate: (nodeId: string) => void;
}

function ConnectionItem({ edge, currentEntityId, entities, onNavigate }: ConnectionItemProps) {
  const [hovered, setHovered] = useState(false);

  const isOutgoing    = edge.from === currentEntityId;
  const otherId       = isOutgoing ? edge.to : edge.from;
  const otherEntity   = entities.find((e) => e.id === otherId);
  const otherName     = otherEntity?.name ?? otherId;
  const otherMeta     = entityTypeMeta(otherEntity?.type ?? '');
  const levelMeta     = LEVEL_META[edge.level] ?? LEVEL_META.neutral;
  const edgeTypeLabel = semanticEdgeType(edge);
  const pct           = Math.round(edge.strength * 100);

  return (
    <button
      onClick={() => onNavigate(otherId)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={`Navegar para: ${otherName}`}
      style={{
        display: 'block', width: '100%', textAlign: 'left',
        padding: '10px 12px',
        background: hovered ? 'var(--bg-overlay, #1f1f2e)' : 'var(--bg-elevated)',
        borderRadius: 8,
        border: `1px solid ${hovered ? 'var(--border-hover)' : 'var(--border)'}`,
        cursor: 'pointer',
        transition: 'all 0.15s',
      }}
    >
      {/* Row 1: direction arrow + name + type badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7 }}>
        {/* Direction arrow */}
        <span style={{
          fontSize: 11, fontWeight: 700, flexShrink: 0,
          color: isOutgoing ? 'var(--accent)' : 'var(--text-muted)',
        }}>
          {isOutgoing ? '→' : '←'}
        </span>

        {/* Connected entity name */}
        <span style={{
          fontSize: 12, fontWeight: 600,
          color: hovered ? 'var(--text-primary)' : 'var(--text-secondary)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          flex: 1, transition: 'color 0.15s',
        }}>
          {otherName}
        </span>

        {/* Entity type badge (color of destination node type) */}
        <span style={{
          fontSize: 9, fontWeight: 700, flexShrink: 0,
          padding: '1px 6px', borderRadius: 4,
          background: `${otherMeta.color}18`,
          border: `1px solid ${otherMeta.color}44`,
          color: otherMeta.color,
          letterSpacing: 0.4, textTransform: 'uppercase',
        }}>
          {otherMeta.shortLabel}
        </span>
      </div>

      {/* Row 2: edge type label + strength badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        {/* Edge type */}
        <span style={{
          fontSize: 10, color: 'var(--text-muted)',
          background: 'var(--bg-surface)', border: '1px solid var(--border-subtle, #1e1e2d)',
          borderRadius: 4, padding: '1px 7px',
          letterSpacing: 0.3, flexShrink: 0,
        }}>
          {edgeTypeLabel}
        </span>

        {/* Strength level */}
        <span style={{
          fontSize: 10, fontWeight: 700, flexShrink: 0,
          padding: '1px 7px', borderRadius: 4,
          background: `${levelMeta.color}18`,
          border: `1px solid ${levelMeta.color}40`,
          color: levelMeta.color,
          marginLeft: 'auto',
        }}>
          {levelMeta.label} · {pct}%
        </span>
      </div>

      {/* Row 3: strength bar */}
      <div style={{
        height: 3, background: 'var(--border)', borderRadius: 2, overflow: 'hidden',
      }}>
        <div style={{
          height: '100%', width: `${pct}%`, borderRadius: 2,
          background: levelMeta.color, transition: 'width 0.4s ease',
        }} />
      </div>
    </button>
  );
}

// ── Slides de animação ────────────────────────────────────────────────────────

const DESKTOP_SLIDE = {
  initial:  { x: 320, opacity: 0 },
  animate:  { x: 0,   opacity: 1 },
  exit:     { x: 320, opacity: 0 },
  transition: { type: 'spring', damping: 28, stiffness: 300 },
};

const MOBILE_SLIDE = {
  initial:  { y: '100%', opacity: 0 },
  animate:  { y: 0,      opacity: 1 },
  exit:     { y: '100%', opacity: 0 },
  transition: { type: 'spring', damping: 30, stiffness: 320 },
};

export function EntityPanel() {
  const { selectedNodeId, graphData, setSelectedNodeId, activeContextId, setError } = useStore();
  const { refreshGraph } = useGraph();
  const { setCenter, getNode } = useReactFlow();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const mobile = useMobile();

  const entity = graphData?.entities.find((e) => e.id === selectedNodeId) ?? null;
  const connections = graphData?.edges.filter(
    (e) => e.from === selectedNodeId || e.to === selectedNodeId
  ) ?? [];

  // Centraliza o canvas no nó com a posição real do ReactFlow
  const centerNode = useCallback(() => {
    if (!entity) return;
    const node = getNode(entity.id);
    if (node) setCenter(node.position.x, node.position.y, { zoom: 1.2, duration: 600 });
  }, [entity, getNode, setCenter]);

  // Seleciona o nó de destino e centraliza o canvas nele
  const navigateToNode = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
    const node = getNode(nodeId);
    if (node) setCenter(node.position.x, node.position.y, { zoom: 1.2, duration: 500 });
  }, [getNode, setCenter, setSelectedNodeId]);

  const color = entity ? entityColor(entity.type) : '#6b7280';

  const [noteContent, setNoteContent] = useState('');
  const [noteStatus, setNoteStatus]   = useState<'idle' | 'saving' | 'saved'>('idle');
  const noteSaveRef                   = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    if (!entity || !activeContextId) return;
    setNoteContent('');
    setNoteStatus('idle');
    api.notes.getEntity(entity.id, activeContextId).then((res) => {
      setNoteContent(res.content ?? '');
    }).catch(() => {});
  }, [entity?.id, activeContextId]);

  function handleNoteChange(html: string) {
    setNoteContent(html);
    setNoteStatus('saving');
    if (!entity || !activeContextId) return;
    if (noteSaveRef.current) clearTimeout(noteSaveRef.current);
    noteSaveRef.current = setTimeout(async () => {
      try {
        await api.notes.saveEntity(entity.id, activeContextId, html);
        setNoteStatus('saved');
      } catch {
        setNoteStatus('idle');
      }
    }, 1500);
  }

  const handleDelete = useCallback(async () => {
    if (!entity) return;
    if (!confirmDelete) { setConfirmDelete(true); return; }
    setConfirmDelete(false);
    try {
      await api.entities.delete(entity.id);
      setSelectedNodeId(null);
      await refreshGraph();
    } catch (err: unknown) {
      setError((err as Error).message ?? 'Erro ao remover entidade');
    }
  }, [entity, confirmDelete, setSelectedNodeId, refreshGraph, setError]);

  const slideVariant = mobile ? MOBILE_SLIDE : DESKTOP_SLIDE;

  const panelStyle: React.CSSProperties = mobile ? {
    position: 'fixed',
    bottom: 'var(--mobile-nav-h)',
    left: 0, right: 0,
    width: '100%',
    maxHeight: '70vh',
    display: 'flex',
    flexDirection: 'column',
    background: 'var(--bg-surface)',
    borderTop: '1px solid var(--border)',
    borderRadius: '16px 16px 0 0',
    overflowY: 'auto',
    flexShrink: 0,
    zIndex: 90,
    boxShadow: '0 -8px 40px rgba(0,0,0,0.6)',
  } : {
    width: 320,
    minWidth: 320,
    display: 'flex',
    flexDirection: 'column',
    background: 'var(--bg-surface)',
    borderLeft: '1px solid var(--border)',
    overflowY: 'auto',
    flexShrink: 0,
  };

  return (
    <AnimatePresence>
      {entity && (
        <motion.aside
          key={entity.id}
          {...slideVariant}
          style={panelStyle}
        >
          {/* Mobile drag handle */}
          {mobile && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 6px' }}>
              <div className="drag-handle-pill" />
            </div>
          )}

          {/* Header */}
          <div style={{
            padding: mobile ? '8px 16px 14px' : '14px 16px',
            borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'flex-start', gap: 12,
            flexShrink: 0,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: `${color}18`,
              border: `2px solid ${color}`,
              boxShadow: `0 0 12px ${color}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, fontSize: 14, fontWeight: 800, color,
            }}>
              {entity.type[0]?.toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontWeight: 700, fontSize: 15, color: 'var(--text-primary)',
                wordBreak: 'break-word', lineHeight: 1.3,
              }}>
                {entity.name}
              </div>
              <span style={{
                display: 'inline-block', marginTop: 5,
                padding: '2px 9px', borderRadius: 4,
                background: `${color}18`,
                border: `1px solid ${color}44`,
                color, fontSize: 10, fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: 0.8,
              }}>
                {entity.type}
              </span>
            </div>
            <button
              onClick={() => setSelectedNodeId(null)}
              style={{
                background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                borderRadius: 6, color: 'var(--text-muted)', cursor: 'pointer',
                width: 28, height: 28, display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: 16, flexShrink: 0,
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)' }}
            >
              ×
            </button>
          </div>

          {/* Body */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '16px 16px 8px' }}>
            {/* Tags */}
            {entity.tags.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{
                  fontSize: 9, color: 'var(--text-muted)',
                  textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: 700,
                }}>
                  Tags
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {entity.tags.map((t) => (
                    <span key={t} style={{
                      padding: '3px 9px',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 6, fontSize: 11, color: 'var(--text-secondary)',
                    }}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Attributes */}
            {Object.keys(entity.attributes).length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span style={{
                  fontSize: 9, color: 'var(--text-muted)',
                  textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: 700,
                }}>
                  Atributos
                </span>
                <div style={{
                  background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '10px 12px',
                  display: 'flex', flexDirection: 'column', gap: 10,
                }}>
                  {Object.entries(entity.attributes).map(([k, v]) => (
                    <KV key={k} label={k} value={String(v)} />
                  ))}
                </div>
              </div>
            )}

            {/* Seção lexical — apenas para palavra_original */}
            {entity.type === 'palavra_original' && (
              <LexicalSection attributes={entity.attributes} />
            )}

            {/* Resumo linguístico — para referencia_biblica com palavra_original conectada */}
            {entity.type === 'referencia_biblica' && (() => {
              const connectedWords = connections
                .map((edge) => {
                  const otherId = edge.from === entity.id ? edge.to : edge.from;
                  return graphData?.entities.find((e) => e.id === otherId);
                })
                .filter((e): e is NonNullable<typeof e> => !!e && e.type === 'palavra_original');
              return connectedWords.length > 0
                ? <LinguisticSummary connectedEntities={connectedWords} />
                : null;
            })()}

            {/* Análise semântica completa — para referencia_biblica e palavra_original */}
            {(entity.type === 'referencia_biblica' || entity.type === 'palavra_original') && (
              <SemanticAnalysisPanel
                reference={
                  entity.type === 'referencia_biblica'
                    ? (entity.attributes.canonical_ref as string | undefined) ?? entity.name
                    : entity.name
                }
                passage={entity.attributes.canonical_ref as string | undefined}
              />
            )}

            {/* Connections */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{
                  fontSize: 9, color: 'var(--text-muted)',
                  textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: 700, flex: 1,
                }}>
                  Conexões
                </span>
                <span style={{
                  padding: '1px 7px', borderRadius: 4,
                  background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                  fontSize: 10, color: 'var(--text-muted)', fontWeight: 700,
                }}>
                  {connections.length}
                </span>
              </div>
              {connections.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  Nenhuma conexão neste contexto
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {connections.map((edge) => (
                    <ConnectionItem
                      key={edge.id}
                      edge={edge}
                      currentEntityId={entity.id}
                      entities={graphData?.entities ?? []}
                      onNavigate={navigateToNode}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Notes */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  fontSize: 9, color: 'var(--text-muted)',
                  textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: 700, flex: 1,
                }}>
                  Notas
                </span>
                {noteStatus === 'saving' && (
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                    </svg>
                    Salvando...
                  </span>
                )}
                {noteStatus === 'saved' && (
                  <span style={{ fontSize: 10, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    Salvo
                  </span>
                )}
              </div>
              {activeContextId && (
                <RichNoteEditor
                  sessionKey={`${entity.id}-${activeContextId}`}
                  initialContent={noteContent}
                  onChange={handleNoteChange}
                  contextId={activeContextId}
                  placeholder="Notas sobre esta entidade..."
                />
              )}
            </div>
          </div>

          {/* Footer actions */}
          <div style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--border)',
            display: 'flex', flexDirection: 'column', gap: 8,
            marginTop: 'auto', flexShrink: 0,
            background: 'var(--bg-surface)',
          }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={centerNode}
                style={{
                  flex: 1, padding: '8px 0', minHeight: 44,
                  background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                  borderRadius: 8, color: 'var(--text-secondary)', fontSize: 12, fontWeight: 500,
                  cursor: 'pointer', transition: 'all 0.15s',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-hover)';
                  (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
                  (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)';
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/>
                </svg>
                Centralizar
              </button>
              <button
                onClick={handleDelete}
                style={{
                  flex: 1, padding: '8px 0', minHeight: 44,
                  background: confirmDelete ? '#ef444422' : 'transparent',
                  border: `1px solid ${confirmDelete ? 'var(--error)' : '#ef444444'}`,
                  borderRadius: 8,
                  color: confirmDelete ? 'var(--error)' : '#f87171',
                  fontSize: 12, cursor: 'pointer', fontWeight: confirmDelete ? 700 : 400,
                  transition: 'all 0.15s',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                </svg>
                {confirmDelete ? 'Confirmar?' : 'Remover'}
              </button>
            </div>
            {confirmDelete && (
              <button
                onClick={() => setConfirmDelete(false)}
                style={{
                  width: '100%', padding: '7px 0', minHeight: 38,
                  background: 'none', border: '1px solid var(--border)',
                  borderRadius: 8, color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
