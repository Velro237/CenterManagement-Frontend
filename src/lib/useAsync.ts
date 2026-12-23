import { NavigationContext } from 'expo-router/react-navigation';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';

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

/**
 * Minimal data-loading hook (no cache). Re-runs when `key` changes and when its screen gets the focus back, so a list
 * under another screen never keeps showing what it was before that screen changed the data.
 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], enabled = true): AsyncState<T> {
  const key = enabled ? JSON.stringify(deps) : null;
  const [result, setResult] = useState<{ key: string; data?: T; error?: Error; loading: boolean }>();
  const seq = useRef(0);
  const fnRef = useRef(fn);
  const currentKey = useRef<string | null>(null);
  useEffect(() => {
    fnRef.current = fn;
    currentKey.current = key;
  });

  const reload = useCallback(async () => {
    if (key === null || key !== currentKey.current) return;
    const id = ++seq.current;
    await Promise.resolve();
    if (id !== seq.current) return;
    setResult((prev) => ({ key, data: prev?.key === key ? prev.data : undefined, loading: true }));
    try {
      const data = await fnRef.current();
      if (id === seq.current) setResult({ key, data, loading: false });
    } catch (e) {
      if (id === seq.current) setResult((prev) => ({ key, data: prev?.key === key ? prev.data : undefined, error: toError(e), loading: false }));
    }
  }, [key]);

  useEffect(() => {
    void reload();
    // Invalidate all outstanding requests, including later manual reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => { seq.current++; };
  }, [reload]);

  // a focus right after mounting falls into the same tick as the first load: `reload` sends one request for both
  const navigation = useContext(NavigationContext);
  useEffect(() => navigation?.addListener('focus', () => void reload()), [navigation, reload]);

  const setData = useCallback((data: T | undefined) => {
    if (key !== null && key === currentKey.current) {
      seq.current++;
      setResult({ key, data, loading: false });
    }
  }, [key]);
  // Never expose the previous person's data while the next request is in flight.
  const current = result?.key === key ? result : undefined;
  return { data: current?.data, error: current?.error, loading: current?.loading ?? enabled, reload, setData };
}

/** Throw Supabase errors as Error instances. */
export function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export const useReloadOnFocus = useReloadOnReturn;

/**
 * Reload when the screen gains focus again (not on the first focus, the initial load already ran).
 * Used where another screen changes the data, e.g. back from "Encaisser" to the student or the finance tab.
 */
export function useReloadOnReturn(reload: () => Promise<void>, useFocus: (cb: () => void) => void) {
  const first = useRef(true);
  const latest = useRef(reload);
  useEffect(() => { latest.current = reload; }, [reload]);
  const cb = useCallback(() => {
    if (!first.current) void latest.current();
    first.current = false;
  }, []);
  // eslint-disable-next-line react-hooks/refs
  useFocus(cb);
}
