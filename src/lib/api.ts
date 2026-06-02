const BASE = '/api';

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = (err as { message?: string; error?: string }).message
      ?? (err as { error?: string }).error
      ?? res.statusText
      ?? `HTTP ${res.status}`;
    throw new Error(msg);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface Document {
  id: string;
  name: string;
  type: 'pdf' | 'txt' | 'md' | 'docx';
  characterCount: number;
  status: 'pending' | 'processing' | 'done' | 'error';
  errorMessage?: string;
  uploadedAt: string;
  contextId: string;
}

export interface SearchResult {
  entity: Entity;
  score: number;
  documents: { document: Document; passage: string; position: number }[];
  relatedEntities: { entity: Entity; sharedDocuments: number; edgeStrength?: number }[];
}

export interface StudyContext {
  id: string;
  name: string;
  description: string;
  filters: string[];
  rules: {
    minStrength?: number;
    maxNodes?: number;
    edgeTypes?: ('semantic' | 'causal' | 'temporal')[];
  };
  createdAt: string;
}

export interface Entity {
  id: string;
  name: string;
  type: string;
  attributes: Record<string, unknown>;
  tags: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiEdge {
  id: string;
  from: string;
  to: string;
  strength: number;
  level: 'strong' | 'medium' | 'weak' | 'neutral';
  type: 'semantic' | 'causal' | 'temporal';
  explanation: string;
  contextId: string;
}

export interface GraphData {
  entities: Entity[];
  edges: ApiEdge[];
}

export interface ExtractionResult {
  entities: Entity[];
  edges: ApiEdge[];
  memberships: Array<{ entityId: string; contextId: string; relevance: number }>;
}

export interface RecalculateDiff {
  added: ApiEdge[];
  updated: ApiEdge[];
  removed: string[];
}

export const api = {
  contexts: {
    list: () =>
      request<StudyContext[]>('GET', '/contexts'),
    create: (data: { name: string; description?: string }) =>
      request<StudyContext>('POST', '/contexts', data),
    delete: (id: string) =>
      request<void>('DELETE', `/contexts/${id}`),
    activate: (id: string) =>
      request<{ activated: boolean; context: StudyContext }>('POST', `/contexts/${id}/activate`),
    recalculate: (id: string) =>
      request<RecalculateDiff>('POST', `/contexts/${id}/recalculate`),
    update: (id: string, data: { name?: string; description?: string; rules?: StudyContext['rules'] }) =>
      request<StudyContext>('PUT', `/contexts/${id}`, data),
  },

  graph: {
    get: (contextId: string) =>
      request<GraphData>('GET', `/graph?contextId=${encodeURIComponent(contextId)}`),
  },

  extract: {
    run: (text: string, contextId: string) =>
      request<ExtractionResult>('POST', '/extract', { text, contextId }),
    extractUrl: (url: string, contextId: string) =>
      request<ExtractionResult & { sourceUrl: string }>('POST', '/extract/url', { url, contextId }),
  },

  entities: {
    get: (id: string) =>
      request<Entity>('GET', `/entities/${id}`),
    delete: (id: string) =>
      request<void>('DELETE', `/entities/${id}`),
  },

  notes: {
    getContext: (contextId: string) =>
      request<{ content: string; updatedAt: string | null }>('GET', `/notes/context/${contextId}`),
    saveContext: (contextId: string, content: string) =>
      request<{ content: string; updatedAt: string }>('PUT', `/notes/context/${contextId}`, { content }),
    getEntity: (entityId: string, contextId: string) =>
      request<{ content: string; updatedAt: string | null }>('GET', `/notes/entity/${entityId}?contextId=${contextId}`),
    saveEntity: (entityId: string, contextId: string, content: string) =>
      request<{ content: string; updatedAt: string }>('PUT', `/notes/entity/${entityId}`, { content, contextId }),
  },

  documents: {
    delete: (id: string) =>
      request<void>('DELETE', `/documents/${id}`),
    upload: async (file: File, contextId: string): Promise<Document> => {
      const form = new FormData();
      form.append('file', file);
      form.append('contextId', contextId);
      const res = await fetch('/api/documents/upload', { method: 'POST', body: form });
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as Record<string, unknown>;
        // Backend sends { error: '...' } for AppError, { message: '...' } for others
        const msg = (body.message ?? body.error ?? res.statusText ?? `HTTP ${res.status}`) as string;
        throw new Error(msg);
      }
      return res.json();
    },
    listByContext: (contextId: string) =>
      request<Document[]>('GET', `/contexts/${contextId}/documents`),
    getById: (id: string) =>
      request<Document>('GET', `/documents/${id}`),
    getEntities: (id: string) =>
      request<{ entity: Entity; passage: string }[]>('GET', `/documents/${id}/entities`),
  },

  search: {
    query: (q: string, contextId: string) =>
      request<SearchResult[]>('GET', `/search?q=${encodeURIComponent(q)}&contextId=${encodeURIComponent(contextId)}`),
  },

  analyze: {
    run: (docs: Array<{ title: string; content: string; modality?: string }>, memoryContext?: string) =>
      request<{ analysis: string }>('POST', '/analyze', { docs, memoryContext }),
  },

  biblical: {
    ask: (question: string, memoryContext?: string) =>
      request<{ intent: string; graphBlock: string; answer: string }>(
        'POST', '/biblical/ask', { question, memoryContext }
      ),

    analyze: (passage: string, reference: string) =>
      request<BiblicalSemanticAnalysis>('POST', '/biblical/analyze', { passage, reference }),

    analyzeWords: (passage: string, reference: string, strong_numbers: string[]) =>
      request<{ reference: string; words: AnalyzedWord[] }>(
        'POST', '/biblical/analyze/words', { passage, reference, strong_numbers }
      ),

    word: (query: string) =>
      request<{ query: string; resolvedStrongNumbers: string[]; found: boolean; lexiconEntries: unknown[] }>(
        'GET', `/biblical/word/${encodeURIComponent(query)}`
      ),

    strong: (strongNumber: string) =>
      request<unknown>('GET', `/biblical/strong/${encodeURIComponent(strongNumber)}`),
  },
};

// ── Tipos do resultado de análise semântica ────────────────────────────────────

export interface AnalyzedWord {
  original:        string;
  transliteration: string;
  strong_number:   string;
  grammar: {
    class:   string;
    tense?:  string;
    voice?:  string;
    mood?:   string;
    person?: string;
    case?:   string;
    gender?: string;
    number?: string;
    binyan?: string;
    state?:  string;
  };
  root:             string;
  root_strong?:     string;
  meanings:         string[];
  semantic_field:   string;
  corpus_usage:     string;
  kjv_translation?: string;
  source_note?:     string;
}

export interface BiblicalSemanticAnalysis {
  reference:     string;
  original_text: string;
  transliteration: string;
  language:      string;
  words:         AnalyzedWord[];
  syntax: {
    structure:                string;
    untranslatable_elements:  string;
    word_order_significance:  string;
    key_particles:            string;
  };
  historical_cultural: string;
  literary: {
    genre:                string;
    genre_impact:         string;
    rhetorical_structure: string;
    intertextual_links:   string[];
  };
  interpretive_tensions: Array<{
    issue:         string;
    tradition_a:   string;
    tradition_b:   string;
    text_evidence: string;
    ambiguity:     string;
  }>;
  synthesis: {
    probable_meaning:    string;
    lost_in_translation: string;
    related_texts:       string[];
    theological_weight:  string;
  };
  generated_at: string;
  sources: { strongs: number; llm: number };
}
