import { screen } from '@testing-library/react-native';
import React from 'react';

import { averagePct, deadlineState, type FilePayment, paymentsByDay, type StudentFile } from '@/api/studentFile';
import { CourseDeadlines, historyText, PaymentHistory } from '@/features/students/StudentFile';
import i18n from '@/i18n';
import studentFr from '@/i18n/locales/student/fr.json';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const pay = (over: Partial<FilePayment>): FilePayment => ({
  id: 'p1',
  batch_id: 'b1',
  amount: 15000,
  method: 'cash',
  reference: null,
  provider: 'manual',
  status: 'paid',
  paid_at: '2026-12-18T09:30:00Z',
  recorded_at: '2026-12-18T09:30:00Z',
  captured_at: null,
  note: null,
  collected_by: { id: 'fd', name: 'Accueil Ngono', role: 'front_desk' },
  online: false,
  receipt: { id: 'r1', number: 'R1-2026-00112' },
  receipt_payment_id: 'p1',
  allocations: [{ fee_id: 'f1', label: 'Livre B1', amount: 15000 }],
  ...over,
});

// the student texts are loaded on demand in the app
beforeAll(() => i18n.addResourceBundle('fr', 'translation', studentFr, true, false));

describe('student file helpers', () => {
  it('averages grades by points', () => {
    expect(averagePct([{ score: 10, max_score: 20 }, { score: 30, max_score: 40 }])).toBe(66.7);
    expect(averagePct([])).toBeNull();
  });
  it('rates a course against its payment deadline', () => {
    const today = '2026-12-21';
    expect(deadlineState({ total: 0, paid: 0, open: 0, overdue: 0, deadline: null }, today)).toBe('none');
    expect(deadlineState({ total: 95000, paid: 95000, open: 0, overdue: 0, deadline: '2027-01-18' }, today)).toBe('paid');
    expect(deadlineState({ total: 95000, paid: 55000, open: 40000, overdue: 40000, deadline: '2027-01-18' }, today)).toBe('late');
    expect(deadlineState({ total: 95000, paid: 55000, open: 40000, overdue: 0, deadline: '2027-01-02' }, today)).toBe('soon');
    expect(deadlineState({ total: 95000, paid: 55000, open: 40000, overdue: 0, deadline: '2027-02-18' }, today)).toBe('ok');
  });
  it('groups collections by day, newest first, failed ones not counted', () => {
    const g = paymentsByDay([pay({ id: 'a' }), pay({ id: 'b', paid_at: '2026-12-20T08:00:00Z', amount: 40000 }), pay({ id: 'c', status: 'failed', paid_at: null, recorded_at: '2026-12-20T09:00:00Z' })]);
    expect(g.map((x) => x.day)).toEqual(['2026-12-20', '2026-12-18']);
    expect(g[0].total).toBe(40000);
  });
  it('turns audit entries into sentences', () => {
    const t = i18n.t.bind(i18n);
    expect(historyText(t, { at: '', action: 'update', table: 'enrolments', reason: null, actor: null, data: { class: 'B1 Soir', status: 'passed', old_status: 'active' } })).toBe('B1 Soir : En cours → Réussi');
    expect(historyText(t, { at: '', action: 'create', table: 'payment_batches', reason: null, actor: null, data: { amount: '40000', method: 'momo' } })).toMatch(/^Paiement encaissé : 40\s000 FCFA/);
  });
});

describe('student file panels', () => {
  it('says who collected a payment, when and how', async () => {
    await renderWithProviders(<PaymentHistory payments={[pay({}), pay({ id: 'p2', online: true, collected_by: null, provider: 'moala', method: 'momo', amount: 40000 })]} />);
    expect(screen.getByTestId('payment-p1-by')).toHaveTextContent(/Encaissé par Accueil Ngono \(Accueil\) · le 18-12-2026/);
    expect(screen.getByTestId('payment-p2-by')).toHaveTextContent(/Payé en ligne moala/);
    expect(screen.getAllByText(/Reçu R1-2026-00112/).length).toBeGreaterThan(0);
  });
  it('shows the deadline per level and the centre rule', async () => {
    const f = {
      policy: { level_deadline_days: 14, level_paid_required: true, block_after_days: null },
      courses: [
        {
          enrolment_id: 'e1',
          class: 'B1 Soir',
          level_key: 'B1',
          language: 'de',
          status: 'active',
          fees: { total: 95000, paid: 55000, open: 40000, overdue: 0, deadline: '2099-01-18' },
        },
      ],
    } as unknown as StudentFile;
    await renderWithProviders(<CourseDeadlines f={f} />);
    expect(screen.getByTestId('deadline-rule')).toHaveTextContent(/14 jours avant la fin du cours/);
    expect(screen.getByTestId('course-deadline-e1')).toHaveTextContent(/à régler avant le 18-01-2099/);
  });
});
