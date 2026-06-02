import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type NodeMouseHandler,
  type EdgeMouseHandler,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { EntityNode } from './EntityNode';
import { RelationEdge } from './RelationEdge';
import { GraphLegend } from './GraphLegend';
import { StrengthFilterBar } from './StrengthFilterBar';
import { EntitySearchBar } from './EntitySearchBar';
import { toFlowGraph, entityColor, type EntityNodeType, type RelationEdgeType } from '../../lib/graphTransform';
import { useStore } from '../../lib/store';
import { useGraph } from '../../hooks/useGraph';
import { api } from '../../lib/api';

// ── Position persistence ───────────────────────────────────────
type PosMap = Record<string, { x: number; y: number }>;

function loadPos(ctxId: string): PosMap {
  try { return JSON.parse(localStorage.getItem(`graph_pos_${ctxId}`) || '{}') } catch { return {} }
}
function savePos(ctxId: string, pos: PosMap) {
  localStorage.setItem(`graph_pos_${ctxId}`, JSON.stringify(pos))
}

// ── Stable node/edge type maps ─────────────────────────────────
const NODE_TYPES = { entityNode: EntityNode };
const EDGE_TYPES = { relationEdge: RelationEdge };

export function GraphCanvas() {
  const { graphData, graphLoading, refreshGraph } = useGraph();
  const {
    selectedNodeId,
    setSelectedNodeId, setSelectedEdgeId,
    recalculating, strengthFilter,
    activeContextId, setError,
  } = useStore();

  // ── Multi-select state ──────────────────────────────────────
  const [selectMode,      setSelectMode]      = useState(false);
  const [multiSelected,   setMultiSelected]   = useState<Set<string>>(new Set());
  const [deleting,        setDeleting]        = useState(false);
  const [confirmBulk,     setConfirmBulk]     = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState<EntityNodeType>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<RelationEdgeType>([]);

  const positionCache  = useRef(new Map<string, { x: number; y: number }>());
  const allEdgesRef    = useRef<RelationEdgeType[]>([]);
  const prevContextRef = useRef<string | null>(null);

  // ── Recompute graph when data or filter changes ────────────
  useEffect(() => {
    if (!graphData) {
      setNodes([]); setEdges([]);
      allEdgesRef.current = [];
      positionCache.current.clear();
      return;
    }

    if (activeContextId && prevContextRef.current !== activeContextId) {
      prevContextRef.current = activeContextId;
      positionCache.current.clear();
      const saved = loadPos(activeContextId);
      Object.entries(saved).forEach(([id, pos]) => positionCache.current.set(id, pos));
    }

    const filtered = strengthFilter === 'all'
      ? graphData
      : { ...graphData, edges: graphData.edges.filter((e) => e.level === strengthFilter) };

    const { nodes: newNodes, edges: newEdges } = toFlowGraph(filtered, positionCache.current);
    allEdgesRef.current = newEdges;
    setEdges([]);

    if (selectedNodeId) {
      const connected    = newEdges.filter((e) => e.source === selectedNodeId || e.target === selectedNodeId);
      const connectedIds = new Set(connected.flatMap((e) => [e.source, e.target]));
      setEdges(connected);
      setNodes(newNodes.map((n) => ({ ...n, data: { ...n.data, isDimmed: !connectedIds.has(n.id) } })));
    } else {
      setNodes(newNodes);
    }
  }, [graphData, strengthFilter, activeContextId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Show/hide edges and dim nodes on selection change ──────
  useEffect(() => {
    if (!selectedNodeId) {
      setEdges([]);
      setNodes((nds) => nds.map((n) => ({ ...n, data: { ...n.data, isDimmed: false } })));
      return;
    }
    const connected    = allEdgesRef.current.filter((e) => e.source === selectedNodeId || e.target === selectedNodeId);
    const connectedIds = new Set(connected.flatMap((e) => [e.source, e.target]));
    setEdges(connected);
    setNodes((nds) => nds.map((n) => ({ ...n, data: { ...n.data, isDimmed: !connectedIds.has(n.id) } })));
  }, [selectedNodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Sync isDimmed when multiSelected changes ──────────────
  useEffect(() => {
    if (!selectMode) {
      setNodes((nds) => nds.map((n) => ({ ...n, data: { ...n.data, isDimmed: false } })));
      return;
    }
    setNodes((nds) => nds.map((n) => ({
      ...n,
      data: {
        ...n.data,
        isDimmed: multiSelected.size > 0 && !multiSelected.has(n.id),
      },
    })));
  }, [multiSelected, selectMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── ReactFlow selection → multiSelected (rubber band + click) ──
  const onSelectionChange = useCallback(
    ({ nodes: selNodes }: { nodes: Node[] }) => {
      if (!selectMode) return;
      setMultiSelected(new Set(selNodes.map((n) => n.id)));
    },
    [selectMode]
  );

  // ── Enter / exit select mode ────────────────────────────────
  const toggleSelectMode = useCallback(() => {
    setSelectMode((v) => {
      if (!v) {
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
      } else {
        // clear ReactFlow's internal selection when leaving
        setNodes((nds) => nds.map((n) => ({
          ...n, selected: false, data: { ...n.data, isDimmed: false },
        })));
      }
      return !v;
    });
    setMultiSelected(new Set());
    setConfirmBulk(false);
  }, [setSelectedNodeId, setSelectedEdgeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Bulk delete ─────────────────────────────────────────────
  const handleBulkDelete = useCallback(async () => {
    if (multiSelected.size === 0) return;
    if (!confirmBulk) { setConfirmBulk(true); return; }
    setConfirmBulk(false);
    setDeleting(true);
    try {
      await Promise.all([...multiSelected].map((id) => api.entities.delete(id)));
      setMultiSelected(new Set());
      setSelectMode(false);
      await refreshGraph();
    } catch (e) {
      setError((e as Error).message ?? 'Erro ao excluir entidades');
    } finally {
      setDeleting(false);
    }
  }, [multiSelected, confirmBulk, refreshGraph, setError]);

  // ── Delete selected node ────────────────────────────────────
  const handleDeleteNode = useCallback(async () => {
    if (!selectedNodeId) return;
    try {
      await api.entities.delete(selectedNodeId);
      setSelectedNodeId(null);
      await refreshGraph();
    } catch (e) {
      console.error('Erro ao excluir entidade:', e);
    }
  }, [selectedNodeId, setSelectedNodeId, refreshGraph]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape' && selectMode) { toggleSelectMode(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault();
        if (selectMode && multiSelected.size > 0) handleBulkDelete();
        else if (selectedNodeId) handleDeleteNode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectMode, multiSelected, selectedNodeId, toggleSelectMode, handleBulkDelete, handleDeleteNode]);

  // ── Handlers ────────────────────────────────────────────────
  const onNodeDragStop = useCallback((_: React.MouseEvent, node: Node) => {
    positionCache.current.set(node.id, node.position);
    if (activeContextId) {
      savePos(activeContextId, Object.fromEntries(positionCache.current));
    }
  }, [activeContextId]);

  const onNodeClick: NodeMouseHandler = useCallback((_e, node) => {
    if (selectMode) {
      // toggle via ReactFlow internal state → onSelectionChange picks it up
      setNodes((nds) => nds.map((n) =>
        n.id === node.id ? { ...n, selected: !n.selected } : n
      ));
      return;
    }
    setSelectedNodeId(selectedNodeId === node.id ? null : node.id);
  }, [selectMode, selectedNodeId, setSelectedNodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const onEdgeClick: EdgeMouseHandler = useCallback((_e, edge) => {
    if (selectMode) return;
    setSelectedEdgeId(edge.id);
  }, [selectMode, setSelectedEdgeId]);

  const onPaneClick = useCallback(() => {
    if (selectMode) {
      setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
      setConfirmBulk(false);
      return;
    }
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  }, [selectMode, setSelectedNodeId, setSelectedEdgeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleResetLayout = useCallback(() => {
    if (!activeContextId || !graphData) return;
    positionCache.current.clear();
    localStorage.removeItem(`graph_pos_${activeContextId}`);
    const filtered = strengthFilter === 'all'
      ? graphData
      : { ...graphData, edges: graphData.edges.filter((e) => e.level === strengthFilter) };
    const { nodes: newNodes, edges: newEdges } = toFlowGraph(filtered, positionCache.current);
    allEdgesRef.current = newEdges;
    setNodes(newNodes);
    setEdges([]);
    setSelectedNodeId(null);
  }, [activeContextId, graphData, strengthFilter, setSelectedNodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Empty / loading states ───────────────────────────────────
  if (!graphData && !graphLoading) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', height: '100%', gap: 16,
        color: 'var(--text-muted)',
      }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
            <circle cx="12" cy="12" r="3"/>
            <circle cx="4"  cy="6"  r="2"/><circle cx="20" cy="6"  r="2"/>
            <circle cx="4"  cy="18" r="2"/><circle cx="20" cy="18" r="2"/>
            <line x1="6" y1="6.5" x2="10" y2="11"/>
            <line x1="18" y1="6.5" x2="14" y2="11"/>
          </svg>
        </div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
            Nenhum contexto selecionado
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Selecione ou crie um contexto para visualizar o grafo
          </p>
        </div>
      </div>
    );
  }

  if (graphLoading) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', height: '100%', gap: 12,
        color: 'var(--text-muted)',
      }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.9s linear infinite' }}>
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
        </svg>
        <p style={{ fontSize: 13 }}>Carregando grafo...</p>
      </div>
    );
  }

  if (graphData?.entities.length === 0) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', height: '100%', gap: 12,
        color: 'var(--text-muted)',
      }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
            <circle cx="12" cy="12" r="3"/>
            <line x1="12" y1="3" x2="12" y2="9"/>
            <line x1="12" y1="15" x2="12" y2="21"/>
          </svg>
        </div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
            Grafo vazio
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Extraia conhecimento de um texto para popular o grafo
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={recalculating ? 'recalculating' : undefined}
      style={{ position: 'absolute', inset: 0 }}
    >
      {/* ── Toolbar unificada — uma única linha sem sobreposições ── */}
      <div style={{
        position: 'absolute', top: 12, left: 12, right: 12, zIndex: 5,
        display: 'flex', alignItems: 'flex-start', gap: 8,
        pointerEvents: 'none', // só os filhos capturam eventos
      }}>
        {/* Zona esquerda: busca */}
        <div style={{ pointerEvents: 'auto' }}>
          <EntitySearchBar />
        </div>

        {/* Zona central: ações — cresce para ocupar o espaço restante */}
        <div style={{
          flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 6, pointerEvents: 'auto',
        }}>
          {/* Reorganizar */}
          <button
            onClick={handleResetLayout}
            title="Reorganizar nós automaticamente"
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '5px 14px',
              background: 'var(--bg-elevated)', border: '1px solid var(--border)',
              borderRadius: 20, cursor: 'pointer',
              fontSize: 11, color: 'var(--text-muted)',
              boxShadow: 'var(--shadow-sm)', transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--accent)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)'; }}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>
            </svg>
            Reorganizar
          </button>

          {/* Selecionar */}
          <button
            onClick={toggleSelectMode}
            title={selectMode ? 'Cancelar seleção (Esc)' : 'Selecionar múltiplos nós para excluir'}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '5px 14px',
              background: selectMode ? '#a78bfa22' : 'var(--bg-elevated)',
              border: `1px solid ${selectMode ? '#a78bfa' : 'var(--border)'}`,
              borderRadius: 20, cursor: 'pointer',
              fontSize: 11, color: selectMode ? '#a78bfa' : 'var(--text-muted)',
              fontWeight: selectMode ? 700 : 400,
              boxShadow: 'var(--shadow-sm)', transition: 'all 0.15s',
            }}
          >
            {selectMode ? (
              <>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
                Cancelar seleção
              </>
            ) : (
              <>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
                Selecionar
              </>
            )}
          </button>
        </div>

        {/* Zona direita: filtro de força */}
        <div style={{ pointerEvents: 'auto' }}>
          <StrengthFilterBar />
        </div>
      </div>

      <GraphLegend />

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        nodesDraggable={true}
        panOnDrag={selectMode ? [1, 2] : [0, 1, 2]}
        panOnScroll={false}
        zoomOnScroll={true}
        zoomOnPinch={true}
        selectionOnDrag={selectMode}
        onSelectionChange={onSelectionChange}
        fitView
        fitViewOptions={{ padding: 0.15, maxZoom: 1.5 }}
        minZoom={0.1}
        maxZoom={3}
        deleteKeyCode={null}
        selectionKeyCode={null}
        style={{ width: '100%', height: '100%' }}
      >
        <Background gap={28} color="var(--border)" />

        <MiniMap
          nodeColor={(n) => entityColor((n as EntityNodeType).data?.entity?.type ?? '')}
          maskColor="rgba(10,10,15,0.75)"
          style={{ bottom: 12, right: 12 }}
        />

        <Controls style={{ bottom: 12, left: 12 }} showInteractive={false} />
      </ReactFlow>

      {/* Bulk-delete bar (select mode) */}
      {selectMode && (
        <div style={{
          position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)',
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'var(--bg-elevated)', border: '1px solid #a78bfa66',
          borderRadius: 24, padding: '7px 16px', zIndex: 5, whiteSpace: 'nowrap',
          boxShadow: '0 4px 20px rgba(167,139,250,0.2)',
        }}>
          <span style={{ fontSize: 12, color: multiSelected.size > 0 ? '#a78bfa' : 'var(--text-muted)', fontWeight: multiSelected.size > 0 ? 700 : 400 }}>
            {multiSelected.size > 0 ? `${multiSelected.size} nó${multiSelected.size > 1 ? 's' : ''} selecionado${multiSelected.size > 1 ? 's' : ''}` : 'Clique nos nós para selecionar'}
          </span>

          {multiSelected.size > 0 && (
            <>
              <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
              <button
                onClick={() => setMultiSelected(new Set())}
                style={{
                  padding: '3px 10px', borderRadius: 12, fontSize: 11,
                  background: 'transparent', border: '1px solid var(--border)',
                  color: 'var(--text-muted)', cursor: 'pointer',
                }}
              >
                Limpar
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={deleting}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '4px 14px', borderRadius: 12, fontSize: 11, fontWeight: 700,
                  background: confirmBulk ? '#ef4444' : '#ef444422',
                  border: `1px solid ${confirmBulk ? '#ef4444' : '#ef444466'}`,
                  color: confirmBulk ? '#fff' : '#ef4444',
                  cursor: deleting ? 'default' : 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                {deleting ? (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                  </svg>
                ) : (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M9 6V4h6v2"/>
                  </svg>
                )}
                {deleting ? 'Excluindo...' : confirmBulk ? `Confirmar exclusão de ${multiSelected.size}` : `Excluir ${multiSelected.size}`}
              </button>
              {confirmBulk && (
                <button
                  onClick={() => setConfirmBulk(false)}
                  style={{
                    padding: '3px 10px', borderRadius: 12, fontSize: 11,
                    background: 'transparent', border: '1px solid var(--border)',
                    color: 'var(--text-muted)', cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Hint pill (normal mode) */}
      {!selectMode && nodes.length > 0 && !selectedNodeId && (
        <div style={{
          position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)',
          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          borderRadius: 20, padding: '6px 16px', pointerEvents: 'none',
          fontSize: 11, color: 'var(--text-muted)', zIndex: 5, whiteSpace: 'nowrap',
          boxShadow: 'var(--shadow-sm)',
        }}>
          Clique num nó para revelar conexões · Arraste para mover
        </div>
      )}
    </div>
  );
}
