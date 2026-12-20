import { useCallback, useEffect, useRef, useState } from 'react';

export interface AsyncState<T> {
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
  reload: () => Promise<void>;
  setData: (d: T | undefined) => void;
}

function toError(e: unknown): Error {
  return e instanceof Error ? e : new Error(String((e as { message?: string })?.message ?? e));
}

/** Minimal data-loading hook (no cache). Re-runs when `key` changes. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], enabled = true): AsyncState<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(enabled);
  const seq = useRef(0);
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const key = JSON.stringify(deps);

  const reload = useCallback(async () => {
    if (!enabled) return;
    const id = ++seq.current;
    await Promise.resolve();
    setLoading(true);
    setError(undefined);
    try {
      const r = await fnRef.current();
      if (id === seq.current) setData(r);
    } catch (e) {
      if (id === seq.current) setError(toError(e));
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void Promise.resolve().then(reload);
  }, [reload, key]);

  return { data, error, loading, reload, setData };
}

/** Throw Supabase errors as Error instances. */
export function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** Reload whenever the screen gains focus (e.g. after returning from the pass purchase). */
export function useReloadOnFocus(reload: () => Promise<void>, useFocus: (cb: () => void) => void) {
  const cb = useCallback(() => {
    void reload();
  }, [reload]);
  useFocus(cb);
}

/**
 * Reload when the screen gains focus again (not on the first focus, the initial load already ran).
 * Used where another screen changes the data, e.g. back from "Encaisser" to the student or the finance tab.
 */
export function useReloadOnReturn(reload: () => Promise<void>, useFocus: (cb: () => void) => void) {
  const first = useRef(true);
  const cb = useCallback(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    void reload();
  }, [reload]);
  // the ref is read inside the focus callback, never during render
  // eslint-disable-next-line react-hooks/refs
  useFocus(cb);
}
