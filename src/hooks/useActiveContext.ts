import { useCallback, useEffect } from 'react';
import { api, type StudyContext } from '../lib/api';
import { useStore } from '../lib/store';

export function useActiveContext() {
  const {
    contexts, activeContextId,
    setContexts, addContext, removeContext,
    setActiveContextId, setGraphData, setGraphLoading, setError,
  } = useStore();

  const updateContext = useCallback(async (
    id: string,
    data: { name?: string; description?: string; rules?: StudyContext['rules'] },
  ) => {
    try {
      const updated = await api.contexts.update(id, data);
      setContexts(contexts.map((c) => (c.id === id ? updated : c)));
      return updated;
    } catch (e: unknown) {
      setError((e as Error).message);
    }
  }, [contexts]);

  useEffect(() => {
    api.contexts.list().then(setContexts).catch((e: Error) => setError(e.message));
  }, []);

  const activateContext = useCallback(async (id: string) => {
    try {
      setGraphLoading(true);
      await api.contexts.activate(id);
      setActiveContextId(id);
      const graph = await api.graph.get(id);
      setGraphData(graph);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setGraphLoading(false);
    }
  }, []);

  const createContext = useCallback(async (name: string, description?: string) => {
    try {
      const ctx = await api.contexts.create({ name, description });
      addContext(ctx);
      return ctx;
    } catch (e: unknown) {
      setError((e as Error).message);
    }
  }, []);

  const deleteContext = useCallback(async (id: string) => {
    try {
      await api.contexts.delete(id);
      removeContext(id);
    } catch (e: unknown) {
      setError((e as Error).message);
    }
  }, []);

  const activeContext = contexts.find((c) => c.id === activeContextId) ?? null;

  return { contexts, activeContextId, activeContext, activateContext, createContext, deleteContext, updateContext };
}
