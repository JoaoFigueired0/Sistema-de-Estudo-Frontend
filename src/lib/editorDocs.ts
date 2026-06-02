export type Modality =
  | 'Bíblico'
  | 'Medicina'
  | 'Matemática'
  | 'Direito'
  | 'História'
  | 'Literatura'
  | 'Outro'

export const MODALITIES: Modality[] = [
  'Bíblico', 'Medicina', 'Matemática', 'Direito', 'História', 'Literatura', 'Outro',
]

export const MODALITY_COLORS: Record<Modality, { bg: string; color: string; border: string }> = {
  'Bíblico':    { color: '#7F77DD', bg: '#7F77DD18', border: '#7F77DD44' },
  'Medicina':   { color: '#1D9E75', bg: '#1D9E7518', border: '#1D9E7544' },
  'Matemática': { color: '#378ADD', bg: '#378ADD18', border: '#378ADD44' },
  'Direito':    { color: '#D85A30', bg: '#D85A3018', border: '#D85A3044' },
  'História':   { color: '#BA7517', bg: '#BA751718', border: '#BA751744' },
  'Literatura': { color: '#D4537E', bg: '#D4537E18', border: '#D4537E44' },
  'Outro':      { color: '#888780', bg: '#88878018', border: '#88878044' },
}

export interface SavedDoc {
  id: string
  title: string
  modality: Modality | null
  content: string
  savedAt: string
  inBoard: boolean
}

const STORAGE_KEY = 'editor_docs'

export function loadEditorDocs(): SavedDoc[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as SavedDoc[]
    return raw.map((d) => ({ ...d, inBoard: d.inBoard ?? false }))
  } catch {
    return []
  }
}

export function saveEditorDocs(docs: SavedDoc[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(docs))
}

export function upsertEditorDoc(doc: SavedDoc): void {
  const docs = loadEditorDocs()
  const idx = docs.findIndex((d) => d.id === doc.id)
  if (idx >= 0) docs[idx] = doc
  else docs.unshift(doc)
  saveEditorDocs(docs)
}

export function toggleDocInBoard(id: string): SavedDoc[] {
  const docs = loadEditorDocs()
  const updated = docs.map((d) => d.id === id ? { ...d, inBoard: !d.inBoard } : d)
  saveEditorDocs(updated)
  return updated
}

// ── Board: manual connections ──────────────────────────────────
export interface ManualConnection {
  source: string
  target: string
}

const MANUAL_KEY    = 'board_manual_connections'
const POSITIONS_KEY = 'board_positions'

export function loadManualConnections(): ManualConnection[] {
  try { return JSON.parse(localStorage.getItem(MANUAL_KEY) || '[]') } catch { return [] }
}
export function saveManualConnections(c: ManualConnection[]): void {
  localStorage.setItem(MANUAL_KEY, JSON.stringify(c))
}

export function loadBoardPositions(): Record<string, { x: number; y: number }> {
  try { return JSON.parse(localStorage.getItem(POSITIONS_KEY) || '{}') } catch { return {} }
}
export function saveBoardPositions(p: Record<string, { x: number; y: number }>): void {
  localStorage.setItem(POSITIONS_KEY, JSON.stringify(p))
}

// ── Connection strength between two docs ──────────────────────
export type ConnectionStrength = 'strong' | 'medium' | 'weak'

function titleKeywords(title: string): Set<string> {
  return new Set(
    title.toLowerCase().split(/\W+/).filter((w) => w.length > 3)
  )
}

export function getAutoStrength(a: SavedDoc, b: SavedDoc): ConnectionStrength | null {
  if (a.modality && b.modality && a.modality === b.modality) return 'strong'
  const ka = titleKeywords(a.title)
  const shared = [...titleKeywords(b.title)].filter((w) => ka.has(w))
  if (shared.length > 0) return 'medium'
  return null
}
