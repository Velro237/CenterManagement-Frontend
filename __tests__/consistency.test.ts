import { act, renderHook, waitFor } from '@testing-library/react-native';

import { normaliseDate } from '@/api/importData';
import { PAGE_SIZE } from '@/config';
import { parseDateTimeInput } from '@/lib/format';
import { createQueue, isNetworkError } from '@/lib/offlineQueue';
import { useAsync } from '@/lib/useAsync';
import { usePages } from '@/lib/usePages';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

it('hides the previous query immediately and ignores results after disabling', async () => {
  const later = deferred<string>();
  const load = jest.fn((key: string) => key === 'a' ? Promise.resolve('first') : later.promise);
  const { result, rerender } = await renderHook((key: string) => useAsync(() => load(key), [key], !!key), { initialProps: 'a' });
  await waitFor(() => expect(result.current.data).toBe('first'));
  await rerender('b');
  expect(result.current.data).toBeUndefined();
  expect(result.current.loading).toBe(true);
  await rerender('');
  await act(async () => later.resolve('stale'));
  expect(result.current.data).toBeUndefined();
  expect(result.current.loading).toBe(false);
});

it('ignores a late page for a different filter and blocks double clicks', async () => {
  const later = deferred<string[]>();
  const full = Array.from({ length: PAGE_SIZE }, (_, index) => String(index));
  const load = jest.fn((q: string, page: number) => page ? later.promise : Promise.resolve(q === 'a' ? full : ['b']));
  const { result, rerender } = await renderHook((q: string) => usePages((p) => load(q, p), [q], true, (x) => x), { initialProps: 'a' });
  await waitFor(() => expect(result.current.hasMore).toBe(true));
  await act(async () => { void result.current.loadMore(); void result.current.loadMore(); });
  expect(load).toHaveBeenCalledTimes(2);
  await rerender('b');
  await act(async () => later.resolve(['stale']));
  await waitFor(() => expect(result.current.rows).toEqual(['b']));
  expect(result.current.hasMore).toBe(false);
});

it('allows retry after a page error and clears later pages on refresh', async () => {
  const full = Array.from({ length: PAGE_SIZE }, (_, i) => String(i));
  const load = jest.fn().mockResolvedValueOnce(full).mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(['0', 'extra']).mockResolvedValueOnce(['fresh']);
  const { result } = await renderHook(() => usePages<string>(load, [], true, (s) => s));
  await waitFor(() => expect(result.current.hasMore).toBe(true));
  await act(async () => result.current.loadMore());
  expect(result.current.moreError?.message).toBe('offline');
  await act(async () => result.current.loadMore());
  expect(result.current.rows).toEqual([...full, 'extra']);
  await act(async () => result.current.state.reload());
  expect(result.current.rows).toEqual(['fresh']);
});

it('serializes offline writes and stops replay when the membership changes', async () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => { data.set(k, v); },
  };
  let active = true;
  const handlers = { payment: jest.fn(async () => { active = false; }) };
  const q = createQueue({ key: 'first', storage, handlers, canReplay: () => active });
  await Promise.all([q.enqueue('payment', 1), q.enqueue('payment', 2)]);
  expect(await q.list()).toHaveLength(2);
  await q.flush();
  expect(handlers.payment).toHaveBeenCalledTimes(1);
  expect((await q.list())[0].payload).toBe(2);
  expect(await createQueue({ key: 'second', storage, handlers }).list()).toEqual([]);
  expect(isNetworkError(new TypeError('invalid argument'))).toBe(false);
  data.set('first', '{');
  await expect(q.enqueue('payment', 3)).rejects.toThrow();
  expect(data.get('first')).toBe('{');
});

it('rejects invalid homework times and classifies download errors correctly', () => {
  expect(parseDateTimeInput('01-04-2027 24:00')).toBeNull();
  expect(parseDateTimeInput('01-04-2027 9:60')).toBeNull();
  expect(parseDateTimeInput('01-04-2027 9:30')?.time).toBe('09:30');
  expect(isNetworkError(new Error('document download failed'))).toBe(false);
});

it.each(['2025-02-29', '2025/2/29', '31.04.2026', '2026-13-01'])('rejects invalid import dates %s', (date) => {
  expect(normaliseDate(date)).toBeNull();
});
