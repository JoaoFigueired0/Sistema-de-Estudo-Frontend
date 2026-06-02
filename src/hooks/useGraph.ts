import { useCallback } from 'react';
import { api } from '../lib/api';
import { useStore } from '../lib/store';

export function useGraph() {
  const { graphData, graphLoading, activeContextId, setGraphData, setGraphLoading, setError } =
    useStore();

  const refreshGraph = useCallback(
    async (contextId?: string) => {
      const id = contextId ?? activeContextId;
      if (!id) return;
      setGraphLoading(true);
      try {
        const data = await api.graph.get(id);
        setGraphData(data);
      } catch (e: unknown) {
        setError((e as Error).message);
      } finally {
        setGraphLoading(false);
      }
    },
    [activeContextId]
  );

  return { graphData, graphLoading, refreshGraph };
}
