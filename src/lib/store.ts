import { create } from 'zustand';
import type { StudyContext, GraphData } from './api';
import type { SavedDoc } from './editorDocs';

export type AppTab = 'board' | 'documents' | 'editor' | 'graph' | 'memory';

interface AppState {
  contexts:        StudyContext[];
  activeContextId: string | null;
  graphData:       GraphData | null;
  graphLoading:    boolean;
  selectedNodeId:  string | null;
  selectedEdgeId:  string | null;
  error:           string | null;
  notification:    string | null;
  recalculating:   boolean;
  strengthFilter:  'all' | 'weak' | 'medium' | 'strong';
  activeTab:        AppTab;
  sidebarOpen:      boolean;
  pendingEditorDoc: SavedDoc | null;

  setContexts:        (c: StudyContext[]) => void;
  addContext:         (c: StudyContext) => void;
  removeContext:      (id: string) => void;
  setActiveContextId: (id: string | null) => void;
  setGraphData:       (g: GraphData | null) => void;
  setGraphLoading:    (v: boolean) => void;
  setSelectedNodeId:  (id: string | null) => void;
  setSelectedEdgeId:  (id: string | null) => void;
  setError:           (e: string | null) => void;
  setNotification:    (msg: string | null) => void;
  setRecalculating:   (v: boolean) => void;
  setStrengthFilter:  (v: 'all' | 'weak' | 'medium' | 'strong') => void;
  setActiveTab:         (tab: AppTab) => void;
  setSidebarOpen:       (v: boolean) => void;
  openDocInEditor:      (doc: SavedDoc) => void;
  clearPendingEditorDoc: () => void;
}

export const useStore = create<AppState>((set) => ({
  contexts:        [],
  activeContextId: null,
  graphData:       null,
  graphLoading:    false,
  selectedNodeId:  null,
  selectedEdgeId:  null,
  error:           null,
  notification:    null,
  recalculating:   false,
  strengthFilter:  'all',
  activeTab:        'graph',
  sidebarOpen:      false,
  pendingEditorDoc: null,

  setContexts:        (contexts)        => set({ contexts }),
  addContext:         (ctx)             => set((s) => ({ contexts: [ctx, ...s.contexts] })),
  removeContext:      (id)              => set((s) => ({
    contexts:        s.contexts.filter((c) => c.id !== id),
    activeContextId: s.activeContextId === id ? null : s.activeContextId,
    graphData:       s.activeContextId === id ? null : s.graphData,
  })),
  setActiveContextId: (activeContextId) => set({ activeContextId, selectedNodeId: null, selectedEdgeId: null }),
  setGraphData:       (graphData)       => set({ graphData }),
  setGraphLoading:    (graphLoading)    => set({ graphLoading }),
  setSelectedNodeId:  (selectedNodeId)  => set({ selectedNodeId, selectedEdgeId: null }),
  setSelectedEdgeId:  (selectedEdgeId)  => set({ selectedEdgeId, selectedNodeId: null }),
  setError:           (error)           => set({ error }),
  setNotification:    (notification)    => set({ notification }),
  setRecalculating:   (recalculating)   => set({ recalculating }),
  setStrengthFilter:  (strengthFilter)  => set({ strengthFilter }),
  setActiveTab:         (activeTab)  => set({ activeTab }),
  setSidebarOpen:       (sidebarOpen) => set({ sidebarOpen }),
  openDocInEditor:      (doc)        => set({ pendingEditorDoc: doc, activeTab: 'editor' }),
  clearPendingEditorDoc: ()          => set({ pendingEditorDoc: null }),
}));
