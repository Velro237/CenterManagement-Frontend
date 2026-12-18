import { screen } from '@testing-library/react-native';
import React from 'react';

import { chunk, groupByPeriod, type ReportRow } from '@/api/reports';
import { notificationTarget } from '@/features/common/notificationText';
import { MyReportsCard } from '@/features/reports/MyReportsCard';
import { renderWithProviders } from './test-utils';

let mockOn = true;
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/auth/AuthProvider', () => ({ useModule: () => mockOn }));
jest.mock('@/api/reports', () => ({
  ...jest.requireActual('@/api/reports'),
  myReports: jest.fn(async () => [
    {
      id: 'r1',
      class_name: 'A1 Batch 1',
      period_label: 'Mi-parcours',
      issued_at: '2026-12-16T10:00:00Z',
      language: 'fr',
    },
  ]),
}));

const row = (id: string, key: string, status: 'draft' | 'issued', created: string): ReportRow => ({
  id,
  student_id: id,
  student_name: id,
  period_key: key,
  period_label: key,
  trigger: 'manual',
  language: 'fr',
  status,
  teacher_comment: null,
  issued_at: null,
  signer_name: null,
  created_at: created,
});

describe('reports', () => {
  it('groups by period, newest first, counts drafts', () => {
    const g = groupByPeriod([
      row('a', 'mid', 'issued', '2026-12-01'),
      row('b', 'final', 'draft', '2027-01-27'),
      row('c', 'final', 'issued', '2027-01-27'),
      row('d', 'mid', 'issued', '2026-12-01'),
    ]);
    expect(g.map((p) => [p.key, p.reports.length, p.drafts])).toEqual([
      ['final', 2, 1],
      ['mid', 2, 0],
    ]);
  });
  it('prints in chunks of 60', () => {
    expect(chunk(Array.from({ length: 130 }, (_, i) => i)).map((c) => c.length)).toEqual([60, 60, 10]);
  });
  it('student card lists signed reports; hidden when the module is off', async () => {
    await renderWithProviders(<MyReportsCard centreId="c1" />);
    expect(await screen.findByTestId('my-report-r1')).toHaveTextContent(/Mi-parcours/);
    mockOn = false;
    await renderWithProviders(<MyReportsCard centreId="c1" />);
    expect(screen.queryByTestId('my-reports')).toBeNull();
  });
  it('owner is taken to the course reports to sign', () => {
    expect(notificationTarget('reports_to_sign', 'c1', { class_id: 'k1' })).toBe('/reports/k1');
    expect(notificationTarget('report_available', 'c1', { child_id: 's1' })).toBe('/child/c1/s1');
  });
});
