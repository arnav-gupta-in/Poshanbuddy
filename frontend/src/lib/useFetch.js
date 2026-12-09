import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

/** GET `path` on mount (and whenever it changes). Returns { data, loading, error, reload }. Pass null to skip. */
export function useFetch(path) {
  const [state, setState] = useState({ data: null, loading: !!path, error: null });
  const load = useCallback(async () => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api.get(path);
      setState({ data, loading: false, error: null });
    } catch (e) {
      setState({ data: null, loading: false, error: e.message });
    }
  }, [path]);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}
