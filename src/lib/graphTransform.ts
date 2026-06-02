import type { Node, Edge } from '@xyflow/react';
import type { Entity, ApiEdge, GraphData } from './api';

// ── Paleta canônica de nós ────────────────────────────────────────────────────
// Uma cor por tipo, aplicada consistentemente em todas as visualizações.

export interface NodeTypeMeta {
  color: string;       // cor principal (hex)
  label: string;       // rótulo completo (legenda)
  shortLabel: string;  // 2 letras para o interior do nó
}

export const NODE_TYPE_META: Record<string, NodeTypeMeta> = {
  // ── Tipos teológicos (novos) ──────────────────────────────────────────────
  pessoa:             { color: '#D85A30', label: 'Pessoa',           shortLabel: 'Pe' },
  local:              { color: '#1D9E75', label: 'Local',            shortLabel: 'Lo' },
  evento:             { color: '#BA7517', label: 'Evento',           shortLabel: 'Ev' },
  conceito:           { color: '#7F77DD', label: 'Conceito',         shortLabel: 'Co' },
  referencia_biblica: { color: '#378ADD', label: 'Ref. Bíblica',     shortLabel: 'Rb' },
  palavra_original:   { color: '#D4537E', label: 'Palavra Original', shortLabel: 'Po' },
  tema:               { color: '#639922', label: 'Tema',             shortLabel: 'Tm' },
  organizacao:        { color: '#E24B4A', label: 'Organização',      shortLabel: 'Or' },
  objeto:             { color: '#888780', label: 'Objeto/Doc.',      shortLabel: 'Ob' },

  // ── Tipos legados (mapeados para a paleta canônica) ───────────────────────
  person:   { color: '#D85A30', label: 'Pessoa',   shortLabel: 'Pe' },
  event:    { color: '#BA7517', label: 'Evento',   shortLabel: 'Ev' },
  concept:  { color: '#7F77DD', label: 'Conceito', shortLabel: 'Co' },
  idea:     { color: '#7F77DD', label: 'Ideia',    shortLabel: 'Id' },
  object:   { color: '#888780', label: 'Objeto',   shortLabel: 'Ob' },

  // ── Tipos bíblicos (grafo de conhecimento) ────────────────────────────────
  lemma:    { color: '#D4537E', label: 'Lema',         shortLabel: 'Lm' },
  root:     { color: '#D4537E', label: 'Raiz',         shortLabel: 'Ra' },
  verse:    { color: '#378ADD', label: 'Versículo',    shortLabel: 'Vs' },
  passage:  { color: '#378ADD', label: 'Passagem',     shortLabel: 'Pa' },
  book:     { color: '#378ADD', label: 'Livro',        shortLabel: 'Lv' },
  testament:{ color: '#378ADD', label: 'Testamento',   shortLabel: 'Te' },

  // ── Tipos estruturais (documentos, seções, trechos) ──────────────────────
  secao:    { color: '#888780', label: 'Seção',    shortLabel: 'Se' },
  trecho:   { color: '#888780', label: 'Trecho',   shortLabel: 'Tr' },
};

/** Tipos exibidos na legenda (ordem canônica da spec) */
export const LEGEND_TYPES: Array<{ type: string } & NodeTypeMeta> = [
  { type: 'pessoa',             ...NODE_TYPE_META.pessoa },
  { type: 'local',              ...NODE_TYPE_META.local },
  { type: 'evento',             ...NODE_TYPE_META.evento },
  { type: 'conceito',           ...NODE_TYPE_META.conceito },
  { type: 'referencia_biblica', ...NODE_TYPE_META.referencia_biblica },
  { type: 'palavra_original',   ...NODE_TYPE_META.palavra_original },
  { type: 'tema',               ...NODE_TYPE_META.tema },
  { type: 'objeto',             ...NODE_TYPE_META.objeto },
  { type: 'organizacao',        ...NODE_TYPE_META.organizacao },
];

const FALLBACK_META: NodeTypeMeta = { color: '#6b7280', label: 'Desconhecido', shortLabel: '?' };

export function entityTypeMeta(type: string): NodeTypeMeta {
  return NODE_TYPE_META[type] ?? FALLBACK_META;
}

export function entityColor(type: string): string {
  return entityTypeMeta(type).color;
}

// ── Tipos de dados dos nós e arestas ─────────────────────────────────────────

export type EntityNodeData = {
  entity: Entity;
  hasEdges: boolean;
  connectionCount: number;
  isDimmed: boolean;
};
export type EntityNodeType = Node<EntityNodeData, 'entityNode'>;

export type RelationEdgeData = {
  edge: ApiEdge;
  /** Tipo do nó de origem — usado para herdar a cor na aresta */
  sourceEntityType: string;
};
export type RelationEdgeType = Edge<RelationEdgeData, 'relationEdge'>;

export function toFlowGraph(
  graphData: GraphData,
  existingPositions?: Map<string, { x: number; y: number }>
): { nodes: EntityNodeType[]; edges: RelationEdgeType[] } {
  const { entities, edges } = graphData;

  const connectedIds = new Set<string>();
  edges.forEach((e) => {
    connectedIds.add(e.from);
    connectedIds.add(e.to);
  });

  const connectionCount = new Map<string, number>();
  edges.forEach((e) => {
    connectionCount.set(e.from, (connectionCount.get(e.from) ?? 0) + 1);
    connectionCount.set(e.to,   (connectionCount.get(e.to)   ?? 0) + 1);
  });

  const positions = circularLayout(entities, existingPositions);

  const entityTypeMap = new Map(entities.map((e) => [e.id, e.type]));

  const nodes: EntityNodeType[] = entities.map((entity) => ({
    id: entity.id,
    type: 'entityNode' as const,
    position: positions.get(entity.id) ?? { x: 0, y: 0 },
    data: {
      entity,
      hasEdges: connectedIds.has(entity.id),
      connectionCount: connectionCount.get(entity.id) ?? 0,
      isDimmed: false,
    },
  }));

  const flowEdges: RelationEdgeType[] = edges.map((edge) => ({
    id: edge.id,
    type: 'relationEdge' as const,
    source: edge.from,
    target: edge.to,
    data: {
      edge,
      sourceEntityType: entityTypeMap.get(edge.from) ?? 'concept',
    },
  }));

  return { nodes, edges: flowEdges };
}

function circularLayout(
  entities: Entity[],
  existing?: Map<string, { x: number; y: number }>
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  const n = entities.length;
  if (n === 0) return positions;

  const radius = Math.max(320, n * 80);

  entities.forEach((entity, i) => {
    if (existing?.has(entity.id)) {
      positions.set(entity.id, existing.get(entity.id)!);
    } else {
      const angle = (2 * Math.PI * i) / n - Math.PI / 2;
      positions.set(entity.id, {
        x: Math.round(radius * Math.cos(angle)),
        y: Math.round(radius * Math.sin(angle)),
      });
    }
  });

  return positions;
}
