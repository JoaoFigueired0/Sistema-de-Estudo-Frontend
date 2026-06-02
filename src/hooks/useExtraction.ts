import { useState, useCallback } from 'react';
import { api, type ExtractionResult } from '../lib/api';
import { useStore } from '../lib/store';

export function useExtraction() {
  const { activeContextId, setGraphData, setError } = useStore();
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState<ExtractionResult | null>(null);

  const extract = useCallback(
    async (text: string, contextId?: string): Promise<ExtractionResult> => {
      const id = contextId ?? activeContextId;
      if (!id) throw new Error('Selecione um contexto primeiro');

      setLoading(true);
      try {
        const result = await api.extract.run(text, id);
        setLastResult(result);
        const graph = await api.graph.get(id);
        setGraphData(graph);
        return result;
      } catch (e: unknown) {
        const msg = (e as Error).message;
        setError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [activeContextId]
  );

  return { extract, loading, lastResult };
}
