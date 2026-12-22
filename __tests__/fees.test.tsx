import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { allocate, emptyPlan, type FeePlan, feeErrorKey, newClientKey, parseDue, planTotal, previewLines, saveFeePlan, validatePlan } from '@/api/fees';
import FeePlansScreen from '@/app/fee-plans';
import { createQueue, type KeyValueStorage, MAX_ATTEMPTS } from '@/lib/offlineQueue';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, Stack: { Screen: () => null }, useLocalSearchParams: () => ({}) }));
jest.mock('@/auth/AuthProvider', () => ({ useActive: () => ({ centreId: 'c1', role: 'owner', profileId: 'p1' }) }));
jest.mock('@/api/fees', () => ({ ...jest.requireActual('@/api/fees'), saveFeePlan: jest.fn(async () => 'new'), listFeePlans: jest.fn(async () => []) }));
jest.mock('@/api/classes', () => ({ listLevels: jest.fn(async () => [{ id: 'l1', code: 'A1', level_key: 'A1', language: 'de', hours_total: 120 }]) }));

const plan = (p: Partial<FeePlan>): FeePlan => ({ ...emptyPlan('single'), name: 'P', ...p });

describe('fee plan rules (same as the server)', () => {
  it('validates each scheme', () => {
    expect(validatePlan(plan({ name: '' }))).toBe('fees.errors.name');
    expect(validatePlan(plan({ instalments: [{ amount: 100, due_days: 0 }] }))).toBeNull();
    expect(validatePlan(plan({ instalments: [{ amount: 1, due_days: 0 }, { amount: 1, due_days: 1 }] }))).toBe('fees.errors.one_line');
    expect(validatePlan(plan({ scheme: 'instalments', instalments: [{ amount: 1, due_days: 0 }] }))).toBe('fees.errors.two_lines');
    expect(validatePlan(plan({ instalments: [{ amount: 1 }] }))).toBe('fees.errors.line');
    expect(validatePlan(plan({ scheme: 'monthly', monthly_amount: 15000, months: 0 }))).toBe('fees.errors.monthly');
    expect(validatePlan(plan({ scheme: 'package', level_id: 'l1', package_level_ids: [] }))).toBe('fees.errors.package');
    expect(validatePlan(plan({ discounts: [{ code: 'Bad Code', label: 'x', pct: 10 }] }))).toBe('fees.errors.discount');
    expect(validatePlan(plan({ scheme: 'free', instalments: [] }))).toBeNull();
  });

  it('totals registration, book and course lines', () => {
    expect(planTotal(plan({ registration_fee: 15000, scheme: 'instalments', instalments: [{ amount: 40000, due_days: 0 }, { amount: 65000, due_days: 30 }] }))).toBe(120000);
    expect(planTotal(plan({ scheme: 'monthly', monthly_amount: 15000, months: 3 }))).toBe(45000);
    expect(planTotal(plan({ scheme: 'hourly', hourly_rate: 1000, hours: null }), 40)).toBe(40000);
    expect(planTotal(plan({ book_mode: 'separate', book_fee: 18000, instalments: [{ amount: 80000, due_days: 0 }] }))).toBe(98000);
    expect(planTotal(plan({ scheme: 'free', registration_fee: 0 }))).toBe(0);
  });

  it('previews due dates from the course start (forward only, never before today)', () => {
    const lines = previewLines(plan({ registration_fee: 10000, scheme: 'instalments', instalments: [{ amount: 1, due_days: 0 }, { amount: 2, due_days: 30 }] }), '2027-01-10', '2027-01-01');
    expect(lines.map((l) => l.due)).toEqual(['2027-01-01', '2027-01-10', '2027-02-09']);
    const late = previewLines(plan({ instalments: [{ amount: 1, due_days: 0 }] }), '2026-12-01', '2027-01-05');
    expect(late[0].due).toBe('2027-01-05'); // a student joining late is not overdue on day one
    expect(previewLines(plan({ scheme: 'monthly', monthly_amount: 5, months: 2 }), '2027-01-31', '2027-01-01').map((l) => l.due)).toEqual(['2027-01-31', '2027-02-28']);
  });

  it('keeps anniversaries in short months and matches database limits', () => {
    const monthly = plan({ scheme: 'monthly', monthly_amount: 15, months: 3 });
    expect(previewLines(monthly, '2028-01-31', '2028-01-01').map((l) => l.due)).toEqual(['2028-01-31', '2028-02-29', '2028-03-31']);
    expect(validatePlan({ ...monthly, months: 37 })).toBe('fees.errors.monthly');
    expect(validatePlan(plan({ scheme: 'hourly', hourly_rate: 100, hours: 2001 }))).toBe('fees.errors.hourly');
    expect(validatePlan(plan({ instalments: [{ amount: 1, due_days: -61 }] }))).toBe('fees.errors.line');
    expect(parseDue('31-02-2027')).toEqual({});
    expect(parseDue('10-10-')).toEqual({});
    expect(planTotal(plan({ scheme: 'free', registration_fee: 1200, book_mode: 'separate', book_fee: 10 }))).toBe(0);
  });

  it('reads due inputs as days or a date', () => {
    expect(parseDue('30')).toEqual({ due_days: 30 });
    expect(parseDue('2027-02-01')).toEqual({ due_date: '2027-02-01' });
    expect(parseDue('')).toEqual({ due_days: 0 });
  });
});

describe('payments', () => {
  const fees = [
    { fee_id: 'b', balance: 40000, due_date: '2027-02-01', instalment_no: 2 },
    { fee_id: 'r', balance: 15000, due_date: '2027-01-01', instalment_no: 0 },
    { fee_id: 'a', balance: 40000, due_date: '2027-01-01', instalment_no: 1 },
  ];
  it('allocates to the oldest instalment first, or to the chosen ones', () => {
    expect(allocate(fees, 50000).allocations).toEqual([{ fee_id: 'r', amount: 15000 }, { fee_id: 'a', amount: 35000 }]);
    expect(allocate(fees, 50000, ['b', 'a']).allocations).toEqual([{ fee_id: 'b', amount: 40000 }, { fee_id: 'a', amount: 10000 }]);
    expect(allocate(fees, 200000).rest).toBe(105000);
  });
  it('creates unique client keys and maps server errors', () => {
    expect(newClientKey(1, () => 0.5)).toMatch(/^pay-1-[0-9a-z]{8}$/);
    expect(new Set(Array.from({ length: 50 }, () => newClientKey())).size).toBe(50);
    expect(feeErrorKey('amount 5 exceeds balance 3')).toBe('fees.errors.exceeds');
    expect(feeErrorKey('reason required for a special agreement')).toBe('fees.errors.reason');
    expect(feeErrorKey('client key already used for another payment')).toBe('fees.errors.key_reuse');
  });
  it('offline payments are never dropped, even after many server errors', async () => {
    const data: Record<string, string> = {};
    const storage: KeyValueStorage = { getItem: async (k) => data[k] ?? null, setItem: async (k, v) => void (data[k] = v) };
    const q = createQueue({ storage, handlers: { payment: () => Promise.reject(new Error('boom')), x: () => Promise.reject(new Error('boom')) }, keepKinds: ['payment'] });
    const job = await q.enqueue('payment', { amount: 1 });
    await q.enqueue('x', {});
    for (let i = 0; i < MAX_ATTEMPTS + 2; i++) await q.flush();
    const left = await q.list();
    expect(left.map((j) => j.kind)).toEqual(['payment']);
    expect(left[0].lastError).toBe('boom');
    await q.remove(job.id);
    expect(await q.list()).toEqual([]);
  });
});

describe('fee plan screen', () => {
  it('shows the total while editing and saves a valid plan', async () => {
    await renderWithProviders(<FeePlansScreen />);
    await fireEvent.press(await screen.findByTestId('plan-new'));
    await fireEvent.changeText(screen.getByTestId('plan-name'), 'A1 unique');
    await fireEvent.changeText(screen.getByTestId('plan-registration'), '15000');
    await fireEvent.changeText(screen.getByTestId('plan-line-amount-0'), '100000');
    expect(screen.getByTestId('plan-total')).toHaveTextContent(/115\s000/);
    await fireEvent.press(screen.getByTestId('plan-save'));
    await waitFor(() => expect(saveFeePlan).toHaveBeenCalledWith('c1', expect.objectContaining({ name: 'A1 unique', registration_fee: 15000, scheme: 'single' })));
  });
});
