import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  Panel,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type Connection,
  type NodeMouseHandler,
  BackgroundVariant,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { DocCardNode, type DocCardData } from './DocCardNode'
import { BoardAnalysisPanel } from './BoardAnalysisPanel'
import {
  loadEditorDocs,
  loadManualConnections, saveManualConnections,
  loadBoardPositions, saveBoardPositions,
  getAutoStrength,
  MODALITIES, MODALITY_COLORS,
  type SavedDoc, type ManualConnection, type Modality, type ConnectionStrength,
} from '../../lib/editorDocs'

// ── Edge visual spec ───────────────────────────────────────────
interface EdgeSpec {
  strokeWidth: number
  strokeDasharray?: string
  label: string
  description: string
  sampleColor: string          // color used in legend sample line
}

const EDGE_SPEC: Record<ConnectionStrength, EdgeSpec> = {
  strong: {
    strokeWidth: 2,
    label: 'Mesma modalidade',
    description: 'linha sólida, 2px',
    sampleColor: '#888780',    // replaced per-edge by modality color
  },
  medium: {
    strokeWidth: 1.5,
    strokeDasharray: '10 5',
    label: 'Palavras em comum',
    description: 'linha tracejada, 1.5px',
    sampleColor: '#4a4a6a',
  },
  weak: {
    strokeWidth: 1,
    strokeDasharray: '4 6',
    label: 'Conexão manual',
    description: 'linha pontilhada, 1px',
    sampleColor: '#BA7517',
  },
}

// ── Node types — stable outside component ─────────────────────
const NODE_TYPES = { docCard: DocCardNode }

// ── Board edge ────────────────────────────────────────────────
interface BoardEdge {
  id: string
  source: string
  target: string
  strength: ConnectionStrength
  isManual: boolean
  modalityColor?: string      // only for 'strong'
}

// ── Helpers ───────────────────────────────────────────────────
function goldenSpiral(i: number): { x: number; y: number } {
  const a = i * 2.399963
  const r = 160 + i * 70
  return { x: Math.cos(a) * r, y: Math.sin(a) * r }
}

function computeAllEdges(docs: SavedDoc[], manual: ManualConnection[]): BoardEdge[] {
  const edges: BoardEdge[] = []
  const autoSet = new Set<string>()

  for (let i = 0; i < docs.length; i++) {
    for (let j = i + 1; j < docs.length; j++) {
      const s = getAutoStrength(docs[i], docs[j])
      if (!s) continue
      const key = `${docs[i].id}|${docs[j].id}`
      edges.push({
        id: `auto-${key}`,
        source: docs[i].id,
        target: docs[j].id,
        strength: s,
        isManual: false,
        modalityColor: s === 'strong' && docs[i].modality
          ? MODALITY_COLORS[docs[i].modality!].color
          : undefined,
      })
      autoSet.add(key)
      autoSet.add(`${docs[j].id}|${docs[i].id}`)
    }
  }

  for (const c of manual) {
    if (!docs.find((d) => d.id === c.source) || !docs.find((d) => d.id === c.target)) continue
    const k1 = `${c.source}|${c.target}`
    const k2 = `${c.target}|${c.source}`
    if (!autoSet.has(k1) && !autoSet.has(k2)) {
      edges.push({ id: `manual-${k1}`, source: c.source, target: c.target, strength: 'weak', isManual: true })
    }
  }

  return edges
}

function toRfEdge(e: BoardEdge): Edge {
  const spec = EDGE_SPEC[e.strength]
  const stroke =
    e.strength === 'strong'   ? (e.modalityColor ?? '#888780') :
    e.strength === 'medium'   ? '#4a4a6a' :
    /* weak */                  '#BA7517'

  return {
    id: e.id,
    source: e.source,
    target: e.target,
    type: 'smoothstep',
    style: {
      stroke,
      strokeWidth: spec.strokeWidth,
      ...(spec.strokeDasharray ? { strokeDasharray: spec.strokeDasharray } : {}),
      ...(e.strength === 'strong' ? { filter: `drop-shadow(0 0 4px ${stroke}88)` } : {}),
    },
    data: { isManual: e.isManual },
    animated: false,
  }
}

// ── Expandable colour index (Panel content) ───────────────────
type LegendTab = 'modalities' | 'connections'

interface LegendProps {
  docs: SavedDoc[]
  modalityFilter: Modality | null
  connectMode: boolean
  onFilterModality: (m: Modality | null) => void
  onToggleConnect: () => void
}

function ColorIndex({ docs, modalityFilter, connectMode, onFilterModality, onToggleConnect }: LegendProps) {
  const [expanded, setExpanded] = useState(true)
  const [tab, setTab] = useState<LegendTab>('modalities')

  // Count docs per modality
  const modalityCounts = useMemo(() => {
    const m: Partial<Record<Modality, number>> = {}
    docs.forEach((d) => { if (d.modality) m[d.modality] = (m[d.modality] ?? 0) + 1 })
    return m
  }, [docs])

  const presentModalities = MODALITIES.filter((m) => (modalityCounts[m] ?? 0) > 0)

  return (
    <div style={{
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border)',
      borderRadius: 12,
      overflow: 'hidden',
      boxShadow: '0 6px 24px rgba(0,0,0,0.55)',
      width: 228,
    }}>
      {/* ── Header (always visible) ─────────────────────── */}
      <button
        onClick={() => setExpanded((v) => !v)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 14px',
          background: expanded ? 'var(--bg-surface)' : 'transparent',
          border: 'none',
          borderBottom: expanded ? '1px solid var(--border)' : 'none',
          cursor: 'pointer',
          color: 'var(--text-secondary)',
        }}
      >
        {/* Grid icon */}
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
          <rect x="1" y="1" width="5.5" height="5.5" rx="1" fill="currentColor" opacity=".8"/>
          <rect x="9.5" y="1" width="5.5" height="5.5" rx="1" fill="currentColor" opacity=".6"/>
          <rect x="1" y="9.5" width="5.5" height="5.5" rx="1" fill="currentColor" opacity=".6"/>
          <rect x="9.5" y="9.5" width="5.5" height="5.5" rx="1" fill="currentColor" opacity=".8"/>
        </svg>
        <span style={{ flex: 1, textAlign: 'left', fontSize: 11, fontWeight: 700, letterSpacing: 0.4 }}>
          ÍNDICE DE CORES
        </span>
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
          style={{ transition: 'transform 0.2s', transform: expanded ? 'rotate(0deg)' : 'rotate(180deg)' }}
        >
          <polyline points="18 15 12 9 6 15"/>
        </svg>
      </button>

      {/* ── Body (collapsible) ──────────────────────────── */}
      {expanded && (
        <>
          {/* Tab bar */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
            {([
              { val: 'modalities', label: 'Modalidades' },
              { val: 'connections', label: 'Conexões' },
            ] as { val: LegendTab; label: string }[]).map(({ val, label }) => (
              <button
                key={val}
                onClick={() => setTab(val)}
                style={{
                  flex: 1, padding: '8px 0', fontSize: 11, fontWeight: tab === val ? 700 : 500,
                  background: 'transparent', border: 'none',
                  borderBottom: tab === val ? `2px solid var(--accent)` : '2px solid transparent',
                  color: tab === val ? 'var(--accent)' : 'var(--text-muted)',
                  cursor: 'pointer', transition: 'color 0.15s',
                }}
              >{label}</button>
            ))}
          </div>

          {/* ── Modalidades tab ─────────────────────────── */}
          {tab === 'modalities' && (
            <div style={{ padding: '6px 0' }}>
              {presentModalities.length === 0 ? (
                <p style={{ padding: '12px 14px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
                  Nenhum documento no quadro
                </p>
              ) : (
                <>
                  {presentModalities.map((m) => {
                    const c = MODALITY_COLORS[m]
                    const count = modalityCounts[m] ?? 0
                    const active = modalityFilter === m
                    return (
                      <button
                        key={m}
                        onClick={() => onFilterModality(active ? null : m)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          width: '100%', padding: '7px 14px',
                          background: active ? `${c.color}14` : 'transparent',
                          border: 'none',
                          borderLeft: active ? `3px solid ${c.color}` : '3px solid transparent',
                          cursor: 'pointer', textAlign: 'left',
                          transition: 'background 0.15s, border-left-color 0.15s',
                        }}
                        onMouseEnter={(e) => {
                          if (!active) (e.currentTarget as HTMLButtonElement).style.background = `${c.color}0d`
                        }}
                        onMouseLeave={(e) => {
                          if (!active) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'
                        }}
                      >
                        {/* Color swatch */}
                        <span style={{
                          width: 12, height: 12, borderRadius: 3, flexShrink: 0,
                          background: c.color,
                          boxShadow: active ? `0 0 0 2px ${c.color}55` : 'none',
                          transition: 'box-shadow 0.15s',
                        }} />
                        <span style={{
                          flex: 1, fontSize: 12, fontWeight: active ? 700 : 500,
                          color: active ? c.color : 'var(--text-secondary)',
                          transition: 'color 0.15s',
                        }}>{m}</span>
                        <span style={{
                          fontSize: 10, fontWeight: 600,
                          color: active ? c.color : 'var(--text-muted)',
                          background: active ? `${c.color}18` : 'var(--bg-surface)',
                          border: `1px solid ${active ? c.border : 'var(--border)'}`,
                          borderRadius: 10, padding: '0 6px', lineHeight: '16px',
                          transition: 'all 0.15s',
                        }}>{count}</span>
                      </button>
                    )
                  })}

                  {/* Clear filter row */}
                  {modalityFilter && (
                    <div style={{ padding: '4px 14px 6px' }}>
                      <button
                        onClick={() => onFilterModality(null)}
                        style={{
                          width: '100%', padding: '5px 0',
                          background: 'transparent', border: '1px dashed var(--border)',
                          borderRadius: 6, fontSize: 10, color: 'var(--text-muted)',
                          cursor: 'pointer',
                        }}
                      >
                        Mostrar todas
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ── Conexões tab ────────────────────────────── */}
          {tab === 'connections' && (
            <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Strong */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
                  <svg width="36" height="10" style={{ flexShrink: 0 }}>
                    <line x1="2" y1="5" x2="34" y2="5"
                      stroke="#888780" strokeWidth="2" strokeLinecap="round"
                      style={{ opacity: 0.9 }}/>
                    {/* Rainbow suggestion: the line color changes per modality */}
                    <line x1="2" y1="5" x2="12" y2="5" stroke="#7F77DD" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="12" y1="5" x2="22" y2="5" stroke="#1D9E75" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="22" y1="5" x2="34" y2="5" stroke="#D85A30" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {EDGE_SPEC.strong.label}
                  </span>
                </div>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 0 46px' }}>
                  {EDGE_SPEC.strong.description}, cor da modalidade
                </p>
              </div>

              {/* Medium */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
                  <svg width="36" height="10" style={{ flexShrink: 0 }}>
                    <line x1="2" y1="5" x2="34" y2="5"
                      stroke="#4a4a6a" strokeWidth="1.5" strokeLinecap="round"
                      strokeDasharray="10 5"/>
                  </svg>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {EDGE_SPEC.medium.label}
                  </span>
                </div>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 0 46px' }}>
                  {EDGE_SPEC.medium.description}
                </p>
              </div>

              {/* Weak */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
                  <svg width="36" height="10" style={{ flexShrink: 0 }}>
                    <line x1="2" y1="5" x2="34" y2="5"
                      stroke="#BA7517" strokeWidth="1" strokeLinecap="round"
                      strokeDasharray="4 6"/>
                  </svg>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#BA7517' }}>
                    {EDGE_SPEC.weak.label}
                  </span>
                </div>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 0 46px' }}>
                  {EDGE_SPEC.weak.description}
                </p>
              </div>

              <div style={{ height: 1, background: 'var(--border)' }} />

              {/* Connect mode toggle */}
              <button
                onClick={onToggleConnect}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '7px 10px', borderRadius: 7, width: '100%',
                  border: connectMode ? '1px solid #BA751788' : '1px solid var(--border)',
                  background: connectMode ? '#BA751714' : 'transparent',
                  color: connectMode ? '#BA7517' : 'var(--text-secondary)',
                  fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0 }}>
                  <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                </svg>
                {connectMode ? 'Cancelar conexão' : 'Conectar manualmente'}
              </button>

              {connectMode && (
                <p style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                  Arraste de um nó para outro para criar uma conexão manual.
                  Clique direito na linha pontilhada para remover.
                </p>
              )}

              {!connectMode && (
                <p style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                  Clique em um nó para revelar suas conexões.
                  Clique novamente ou na área vazia para ocultar.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ── BoardInner ────────────────────────────────────────────────
function BoardInner() {
  const posCache = useRef<Record<string, { x: number; y: number }>>({})

  const [docs,            setDocs]            = useState<SavedDoc[]>([])
  const [manual,          setManual]          = useState<ManualConnection[]>([])
  const [selectedId,      setSelectedId]      = useState<string | null>(null)
  const [multiSelectedIds, setMultiSelectedIds] = useState<Set<string>>(new Set())
  const [modalityFilter,  setModalityFilter]  = useState<Modality | null>(null)
  const [connectMode,     setConnectMode]     = useState(false)

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<DocCardData>>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])

  // ── Load on mount ────────────────────────────────────────
  useEffect(() => {
    const boardDocs = loadEditorDocs().filter((d) => d.inBoard)
    const saved     = loadBoardPositions()
    boardDocs.forEach((doc, i) => { if (!saved[doc.id]) saved[doc.id] = goldenSpiral(i) })
    posCache.current = { ...saved }
    setDocs(boardDocs)
    setManual(loadManualConnections())
    setNodes(boardDocs.map((doc) => ({
      id: doc.id, type: 'docCard',
      position: saved[doc.id],
      draggable: true, selectable: false,
      data: { doc, isSelected: false, isDimmed: false, connectMode: false },
    })))
    setEdges([])
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Compute all edges ────────────────────────────────────
  const allEdges = useMemo(() => computeAllEdges(docs, manual), [docs, manual])

  // ── Recompute visible edges when selection changes ───────
  useEffect(() => {
    if (!selectedId && multiSelectedIds.size === 0) { setEdges([]); return }
    if (selectedId) {
      setEdges(allEdges.filter((e) => e.source === selectedId || e.target === selectedId).map(toRfEdge))
      return
    }
    // Multi-select: show edges between selected nodes
    setEdges(allEdges.filter((e) => multiSelectedIds.has(e.source) && multiSelectedIds.has(e.target)).map(toRfEdge))
  }, [selectedId, multiSelectedIds, allEdges]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Update node dim state ────────────────────────────────
  useEffect(() => {
    const connectedSet = new Set<string>()
    if (selectedId) {
      allEdges
        .filter((e) => e.source === selectedId || e.target === selectedId)
        .forEach((e) => { connectedSet.add(e.source); connectedSet.add(e.target) })
    }

    setNodes((nds) =>
      nds.map((n) => {
        const doc = (n.data as DocCardData).doc
        let dimBySelect = false
        if (selectedId)               dimBySelect = !connectedSet.has(n.id)
        else if (multiSelectedIds.size > 0) dimBySelect = !multiSelectedIds.has(n.id)
        const dimByModality = modalityFilter !== null && doc.modality !== modalityFilter
        return {
          ...n,
          data: {
            ...n.data,
            isSelected:  n.id === selectedId || multiSelectedIds.has(n.id),
            isDimmed:    dimBySelect || dimByModality,
            connectMode,
          },
        }
      })
    )
  }, [selectedId, multiSelectedIds, modalityFilter, connectMode, allEdges]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Event handlers ───────────────────────────────────────
  const handleNodeClick: NodeMouseHandler = useCallback((e, node) => {
    const isCtrl = e.ctrlKey || e.metaKey
    setModalityFilter(null)
    if (isCtrl) {
      setSelectedId(null)
      setMultiSelectedIds((prev) => {
        const next = new Set(prev)
        if (next.has(node.id)) next.delete(node.id)
        else next.add(node.id)
        return next
      })
      return
    }
    setMultiSelectedIds(new Set())
    setSelectedId((prev) => (prev === node.id ? null : node.id))
  }, [])

  const handlePaneClick = useCallback(() => {
    setSelectedId(null)
    setMultiSelectedIds(new Set())
  }, [])

  const handleNodeDragStop = useCallback((_: React.MouseEvent, node: Node) => {
    posCache.current[node.id] = node.position
    saveBoardPositions({ ...posCache.current })
  }, [])

  const handleConnect = useCallback((conn: Connection) => {
    if (!conn.source || !conn.target || conn.source === conn.target) return
    const existing = loadManualConnections()
    const dup = existing.find(
      (c) =>
        (c.source === conn.source && c.target === conn.target) ||
        (c.source === conn.target && c.target === conn.source),
    )
    if (!dup) {
      const updated = [...existing, { source: conn.source, target: conn.target }]
      saveManualConnections(updated)
      setManual(updated)
    }
  }, [])

  const handleEdgeContextMenu = useCallback((e: React.MouseEvent, edge: Edge) => {
    if (!edge.data?.isManual) return
    e.preventDefault()
    const updated = loadManualConnections().filter(
      (c) =>
        !(c.source === edge.source && c.target === edge.target) &&
        !(c.source === edge.target && c.target === edge.source),
    )
    saveManualConnections(updated)
    setManual(updated)
  }, [])

  const handleFilterModality = useCallback((m: Modality | null) => {
    setSelectedId(null)
    setMultiSelectedIds(new Set())
    setModalityFilter((prev) => (prev === m ? null : m))
  }, [])

  // ── Docs currently selected (for analysis panel) ─────────
  const selectedDocs = useMemo((): SavedDoc[] => {
    if (multiSelectedIds.size > 0) return docs.filter((d) => multiSelectedIds.has(d.id))
    if (selectedId) return docs.filter((d) => d.id === selectedId)
    return []
  }, [docs, selectedId, multiSelectedIds])

  const handleToggleConnect = useCallback(() => {
    setConnectMode((v) => !v)
  }, [])

  // ── Empty state ──────────────────────────────────────────
  if (docs.length === 0) {
    return (
      <div style={{
        width: '100%', height: '100%',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 16, color: 'var(--text-muted)', background: 'var(--bg-base)',
      }}>
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
          <rect x="3"  y="3"  width="7" height="7" rx="1"/>
          <rect x="14" y="3"  width="7" height="7" rx="1"/>
          <rect x="14" y="14" width="7" height="7" rx="1"/>
          <rect x="3"  y="14" width="7" height="7" rx="1"/>
        </svg>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Quadro vazio</p>
          <p style={{ fontSize: 13 }}>
            Envie documentos para o quadro pela aba{' '}
            <strong style={{ color: 'var(--text-secondary)' }}>Documentos</strong>
          </p>
        </div>
      </div>
    )
  }

  const clearSelection = useCallback(() => {
    setSelectedId(null)
    setMultiSelectedIds(new Set())
  }, [])

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex' }}>

      {/* ── Canvas ──────────────────────────────────────── */}
      <div style={{ flex: 1, minWidth: 0 }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        onNodeDragStop={handleNodeDragStop}
        onConnect={handleConnect}
        onEdgeContextMenu={handleEdgeContextMenu}
        nodesConnectable={connectMode}
        elementsSelectable={false}
        deleteKeyCode={null}
        selectionKeyCode={null}
        fitView
        fitViewOptions={{ padding: 0.2, maxZoom: 1.2 }}
        minZoom={0.1}
        maxZoom={3}
        panOnScroll
        panOnDrag
        zoomOnPinch
        zoomOnScroll={false}
      >
        <Background variant={BackgroundVariant.Dots} gap={24} color="var(--border)" />
        <Controls style={{ bottom: 16, right: 16 }} showInteractive={false} />

        {/* ── Expandable colour index ──────────────────── */}
        <Panel position="bottom-left">
          <ColorIndex
            docs={docs}
            modalityFilter={modalityFilter}
            connectMode={connectMode}
            onFilterModality={handleFilterModality}
            onToggleConnect={handleToggleConnect}
          />
        </Panel>

        {/* ── Status badge ─────────────────────────────── */}
        <Panel position="top-right">
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 8, padding: '5px 12px',
            fontSize: 12, color: 'var(--text-secondary)',
          }}>
            {modalityFilter && (
              <>
                <span style={{
                  width: 8, height: 8, borderRadius: 2, flexShrink: 0,
                  background: MODALITY_COLORS[modalityFilter].color,
                }}/>
                <span style={{ color: MODALITY_COLORS[modalityFilter].color, fontWeight: 600 }}>
                  {modalityFilter}
                </span>
                <span style={{ color: 'var(--border)' }}>·</span>
              </>
            )}
            {docs.length} documento{docs.length !== 1 ? 's' : ''} no quadro
            {multiSelectedIds.size > 0 && (
              <>
                <span style={{ color: 'var(--border)' }}>·</span>
                <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                  {multiSelectedIds.size} selecionados
                </span>
              </>
            )}
          </div>
        </Panel>

        {/* ── Multi-select hint ────────────────────────── */}
        <Panel position="top-center">
          {selectedId === null && multiSelectedIds.size === 0 && (
            <div style={{
              background: 'var(--bg-elevated)', border: '1px solid var(--border)',
              borderRadius: 20, padding: '5px 14px',
              fontSize: 11, color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}>
              Clique para analisar · Ctrl+Clique para comparar múltiplos
            </div>
          )}
        </Panel>
      </ReactFlow>
      </div>{/* end canvas wrapper */}

      {/* ── Analysis panel ──────────────────────────────── */}
      {selectedDocs.length > 0 && (
        <BoardAnalysisPanel docs={selectedDocs} onClose={clearSelection} />
      )}

    </div>
  )
}

// ── Public export ─────────────────────────────────────────────
export function BoardCanvas() {
  return (
    <ReactFlowProvider>
      <BoardInner />
    </ReactFlowProvider>
  )
}
