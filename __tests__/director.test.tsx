import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { changeLanguage, t as i18nT } from 'i18next';
import React from 'react';

import { collectionRate, type DirectorDashboard as Dash, shiftDay } from '@/api/director';
import type { StaffRow } from '@/api/admin';
import { staffActions } from '@/app/(app)/staff';
import { DirectorDashboard } from '@/features/director/DirectorDashboard';
import { notificationTarget, notificationText } from '@/features/common/notificationText';
import { tabsForRole } from '@/navigation/roles';
import { renderWithProviders } from './test-utils';

const mockGet = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/auth/AuthProvider', () => ({ useActive: () => ({ centreId: 'c1' }) }));
jest.mock('@/api/director', () => ({
  ...jest.requireActual('@/api/director'),
  getDirectorDashboard: (...a: unknown[]) => mockGet(...a),
}));

const dash = (over: Partial<Dash> = {}): Dash => ({
  day: '2026-12-17',
  centre: 'Institut Démo',
  summary_on: true,
  collected_day: 45000,
  payments_day: 3,
  collected_month: 600000,
  expected_month: 800000,
  overdue_total: 192500,
  overdue_students: 4,
  sessions_day: 8,
  sessions_marked: 7,
  marked: 112,
  present: 103,
  absent: 9,
  attendance_pct: 92,
  active_students: 140,
  new_enrolments_day: 1,
  new_enrolments_7d: 5,
  open_tasks: 2,
  reports_to_sign: 0,
  overrides_7d: 0,
  week: [{ day: '2026-12-17', collected: 45000, attendance_pct: 92 }],
  top_overdue: [{ student: 'Aïcha Fictive', balance: 60000, days_late: 12 }],
  classes: [{ class: 'A1 Batch 1', students: 20, attendance_pct: 88 }],
  ...over,
});

describe('director view', () => {
  beforeAll(() => changeLanguage('en'));
  beforeEach(() => mockGet.mockReset());

  it('computes collection rate and shifts days across months', () => {
    expect(collectionRate({ collected_month: 600000, expected_month: 800000 })).toBe(75);
    expect(collectionRate({ collected_month: 900000, expected_month: 800000 })).toBe(100);
    expect(collectionRate({ collected_month: 5, expected_month: 0 })).toBeNull();
    expect(shiftDay('2026-12-01', -1)).toBe('2026-11-30');
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('gives the viewer only home and more, and no role switch on its staff row', () => {
    expect(tabsForRole('director_viewer')).toEqual(['home', 'more']);
    const row = {
      membership_id: 'm',
      profile_id: 'p',
      full_name: 'X',
      phone: null,
      email: null,
      role: 'director_viewer',
      status: 'active',
      is_me: false,
      open_classes: 0,
    } as unknown as StaffRow;
    // remote director and tutor can now be switched to another staff role (QA round 3)
    expect(staffActions(row)).toEqual({ toggle: true, changeRole: true, remove: true, rights: false });
    expect(staffActions({ ...row, role: 'tutor' } as StaffRow).changeRole).toBe(true);
    expect(staffActions({ ...row, role: 'teacher' } as StaffRow).changeRole).toBe(true);
  });

  it('renders the daily summary notification and opens the dashboard', () => {
    const text = notificationText(i18nT, 'daily_summary', {
      centre_name: 'Institut Démo',
      date: '2026-12-17',
      collected: '45 000 FCFA',
      attendance: '92',
      absent: 9,
      overdue: '192 500 FCFA',
    });
    expect(text).toContain('Institut Démo');
    expect(text).toContain('45 000 FCFA');
    expect(text).toContain('92 %');
    expect(notificationTarget('daily_summary', 'c1', {})).toBe('/director');
  });

  it('shows figures read-only and steps back one day', async () => {
    mockGet.mockResolvedValue(dash());
    renderWithProviders(<DirectorDashboard />);
    await waitFor(() => expect(screen.getByTestId('director-day')).toBeTruthy());
    expect(mockGet).toHaveBeenLastCalledWith('c1', undefined);
    expect(screen.getByText('Aïcha Fictive')).toBeTruthy();
    expect(screen.getAllByText('92 %').length).toBeGreaterThan(0);
    expect(screen.getByText('88 %')).toBeTruthy();
    expect(screen.queryByTestId('director-next')).toBeNull();
    fireEvent.press(screen.getByTestId('director-prev'));
    await waitFor(() => expect(mockGet).toHaveBeenLastCalledWith('c1', '2026-12-16'));
  });

  it('says when no summary is sent and hides empty lists', async () => {
    mockGet.mockResolvedValue(dash({ summary_on: false, top_overdue: [], classes: [], attendance_pct: null }));
    renderWithProviders(<DirectorDashboard />);
    await waitFor(() => expect(screen.getByTestId('director-summary-state')).toBeTruthy());
    expect(screen.getByTestId('director-summary-state').props.children).toMatch(/No daily summary/);
    expect(screen.queryByText('Largest overdue balances')).toBeNull();
  });
});
