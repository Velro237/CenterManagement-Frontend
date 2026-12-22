import { useRef, useState } from 'react';

import { PAGE_SIZE } from '@/config';
import { useAsync } from './useAsync';

interface Pages<T> {
  first: T[];
  extra: T[];
  next: number;
  more: boolean;
  loading: boolean;
  error?: Error;
}

/** Later pages belong to one specific first-page response, including after refresh. */
export function usePages<T>(load: (page: number) => Promise<T[]>, deps: unknown[], enabled: boolean, id: (item: T) => string) {
  const state = useAsync(() => load(0), deps, enabled);
  const first = state.data;
  const [pages, setPages] = useState<Pages<T>>();
  const running = useRef<T[] | undefined>(undefined);
  const current = pages && pages.first === first ? pages : undefined;
  const rows = first ? [...first, ...(current?.extra ?? [])] : [];
  const hasMore = current?.more ?? first?.length === PAGE_SIZE;
  const loadMore = async () => {
    if (!first || state.loading || !hasMore || running.current === first) return;
    running.current = first;
    const base = { first, extra: current?.extra ?? [], next: current?.next ?? 1, more: true };
    setPages({ ...base, loading: true });
    try {
      const result = await load(base.next);
      const seen = new Set(rows.map(id));
      const extra = base.extra.concat(result.filter((row) => !seen.has(id(row))));
      setPages((p) => p?.first === first ? { first, extra, next: base.next + 1, more: result.length === PAGE_SIZE, loading: false } : p);
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      setPages((p) => p?.first === first ? { ...base, error, loading: false } : p);
    } finally {
      if (running.current === first) running.current = undefined;
    }
  };
  return { state, rows, hasMore, loadMore, loadingMore: current?.loading, moreError: current?.error };
}
