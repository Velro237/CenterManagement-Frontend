import { act, fireEvent, screen } from '@testing-library/react-native';
import React from 'react';

import type { AuditRow, Gamification } from '@/api/polish';
import { buildDeductions } from '@/app/payroll';
import { OfflineBanner } from '@/features/common/OfflineBanner';
import { AuditRowCard, describeChange } from '@/features/polish/AuditRowCard';
import { BarChart, compactXAF, monthLabel } from '@/features/polish/BarChart';
import { GamificationCard } from '@/features/polish/GamificationCard';
import { AttendanceSheet } from '@/features/teacher/AttendanceSheet';
import { monthRange } from '@/lib/format';
import { createQueue, isNetworkError, type KeyValueStorage, MAX_ATTEMPTS } from '@/lib/offlineQueue';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, Stack: { Screen: () => null }, useLocalSearchParams: () => ({}) }));
jest.mock('@/auth/AuthProvider', () => ({ useActive: () => ({ centreId: 'c1', role: 'owner', profileId: 'p1' }) }));

function memStorage(): KeyValueStorage & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return { data, getItem: async (k) => data[k] ?? null, setItem: async (k, v) => void (data[k] = v) };
}
const offline = () => Promise.reject(new TypeError('Network request failed'));

describe('offline queue', () => {
  it('classifies network vs server errors', () => {
    expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isNetworkError(new Error('Network request failed'))).toBe(true);
    expect(isNetworkError(new Error('new row violates row-level security policy'))).toBe(false);
  });

  it('runs immediately when online, queues on a network error and replays in order', async () => {
    const storage = memStorage();
    const sent: string[] = [];
    let online = false;
    const q = createQueue({ storage, handlers: { attendance: (p: { id: string }) => (online ? Promise.resolve(void sent.push(p.id)) : offline()) } });
    expect(await q.runOrQueue('attendance', { id: 'a' })).toEqual({ queued: true });
    expect(await q.runOrQueue('attendance', { id: 'b' })).toEqual({ queued: true });
    expect(await q.list()).toHaveLength(2);
    expect(await q.flush()).toEqual({ done: 0, failed: 0 }); // still offline: nothing lost
    expect(await q.list()).toHaveLength(2);
    online = true;
    expect(await q.flush()).toEqual({ done: 2, failed: 0 });
    expect(sent).toEqual(['a', 'b']);
    expect(await q.list()).toEqual([]);
    expect(await q.runOrQueue('attendance', { id: 'c' })).toEqual({ queued: false });
  });

  it('server errors are not queued by runOrQueue (the user must see them)', async () => {
    const q = createQueue({ storage: memStorage(), handlers: { x: () => Promise.reject(new Error('not allowed')) } });
    await expect(q.runOrQueue('x', {})).rejects.toThrow('not allowed');
    expect(await q.list()).toEqual([]);
  });

  it('a job failing on the server is retried later and dropped after MAX_ATTEMPTS', async () => {
    const q = createQueue({ storage: memStorage(), handlers: { x: () => Promise.reject(new Error('boom')) } });
    await q.enqueue('x', {});
    for (let i = 1; i < MAX_ATTEMPTS; i++) {
      await q.flush();
      expect((await q.list())[0]).toMatchObject({ attempts: i, lastError: 'boom' });
    }
    await q.flush();
    expect(await q.list()).toEqual([]);
  });

  it('keeps jobs enqueued while a flush is running', async () => {
    let release!: () => void;
    const q = createQueue({ storage: memStorage(), handlers: { x: () => new Promise<void>((r) => (release = r)) } });
    await q.enqueue('x', { n: 1 });
    const running = q.flush();
    await new Promise((r) => setTimeout(r, 0));
    await q.enqueue('x', { n: 2 });
    release();
    await running;
    expect((await q.list()).map((j) => j.payload)).toEqual([{ n: 2 }]);
  });

  it('banner shows pending jobs and retries', async () => {
    const onRetry = jest.fn();
    await renderWithProviders(<OfflineBanner jobs={[{ id: '1', kind: 'attendance', payload: {}, createdAt: '', attempts: 0 }]} onRetry={onRetry} />);
    expect(screen.getByTestId('offline-banner')).toHaveTextContent(/1 action en attente de connexion/);
    await fireEvent.press(screen.getByTestId('offline-retry'));
    expect(onRetry).toHaveBeenCalled();
  });

  it('attendance sheet tells the teacher when the save was queued offline', async () => {
    const roster = [{ student_id: 's1', full_name: 'Amina Bello', status: 'present' as const, note: null }];
    await renderWithProviders(<AttendanceSheet roster={roster} onSave={jest.fn().mockResolvedValue({ queued: true })} />);
    await act(async () => fireEvent.press(screen.getByTestId('attendance-save')));
    expect(screen.getByTestId('attendance-saved')).toHaveTextContent(/enregistrée\(s\) sur l'appareil/);
  });
});

describe('payroll, stats and audit helpers', () => {
  it('builds deductions only from positive whole amounts', () => {
    expect(buildDeductions({ t1: '10 000', t2: '', t3: '0', t4: 'abc' }, 'Avance')).toEqual({ t1: [{ label: 'Avance', amount: 10000 }] });
  });
  it('month ranges', () => {
    const [a, b] = monthRange(0);
    expect(a).toMatch(/^\d{4}-\d{2}-01$/);
    expect(b.slice(0, 7)).toBe(a.slice(0, 7));
    const [c] = monthRange(-1);
    expect(c < a).toBe(true);
  });
  it('chart labels', () => {
    expect(compactXAF(1_250_000)).toBe('1,3 M');
    expect(compactXAF(85_400)).toBe('85 k');
    expect(monthLabel('2026-11', 'fr')).toMatch(/nov/);
  });
  it('bar chart renders values, gaps as dashes', async () => {
    await renderWithProviders(<BarChart data={[{ label: 'oct.', value: 50 }, { label: 'nov.', value: null }]} format={(n) => `${n}%`} testID="c" />);
    expect(screen.getByTestId('c')).toHaveTextContent(/50%oct\.–nov\./);
  });
  const row: AuditRow = {
    id: 1, at: '2026-12-17T09:30:00Z', action: 'update', table_name: 'levels', record_id: 'x', reason: null, ip: null, actor_profile_id: 'p9', actor_name: 'Accueil Ngono',
    changed_fields: ['price_book'], before: { price_book: 15000 }, after: { price_book: 16000 },
  };
  it('describes changes in plain words', () => {
    expect(describeChange(row)).toEqual(['price_book: 15000 → 16000']);
    expect(describeChange({ ...row, action: 'revoke', changed_fields: null, reason: 'Fraude' })).toEqual(['Fraude']);
  });
  it('audit row lets the owner filter on the person', async () => {
    const onActor = jest.fn();
    await renderWithProviders(<AuditRowCard r={row} onActor={onActor} />);
    expect(screen.getByText('Modification · Niveaux & prix')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('audit-filter-actor'));
    expect(onActor).toHaveBeenCalledWith('p9', 'Accueil Ngono');
  });
});

describe('GamificationCard', () => {
  const g: Gamification = {
    points_total: 420, points_week: 120, streak: 5, longest_streak: 9, active_today: true,
    challenge: { date: '2026-12-17', exercise: true, game: false, reviews: 3, reviews_target: 5, completed: false },
    badges: [{ key: 'first_exercise', earned: true }, { key: 'streak_7', earned: true }, { key: 'mock_passed', earned: false }],
  };
  it('shows streak, points, challenge progress and earned badges', async () => {
    await renderWithProviders(<GamificationCard g={g} classId="k1" />);
    expect(screen.getByTestId('streak')).toHaveTextContent(/5jours de suite$/);
    expect(screen.getByTestId('points')).toHaveTextContent(/420points · 120 cette semaine$/);
    expect(screen.getByText('Révisions 3/5')).toBeTruthy();
    expect(screen.getByTestId('badge-streak_7-earned')).toBeTruthy();
    expect(screen.getByTestId('badge-mock_passed')).toBeTruthy();
  });
});
