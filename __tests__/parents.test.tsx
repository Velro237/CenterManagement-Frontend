import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { attendanceTone, inviteGuardian, parentsAvailable, requestMeeting, validPhone } from '@/api/parents';
import ChildScreen from '@/app/child/[centre]/[id]';
import { notificationTarget, notificationText } from '@/features/common/notificationText';
import { ParentHome } from '@/features/parents/ParentHome';
import { GuardiansSection } from '@/features/students/GuardiansSection';
import { renderWithProviders } from './test-utils';

const mockPush = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a) },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ centre: 'c1', id: 's1' }),
}));
jest.mock('@/auth/AuthProvider', () => ({
  useAuth: () => ({ profile: { id: 'p1', full_name: 'Maman Démo' } }),
  useActive: () => ({ centreId: 'c1', role: 'front_desk', profileId: 'p1' }),
  useModule: () => false,
  useSetting: (_k: string, fallback: unknown) => fallback,
}));
const mockOverview = {
  student: { id: 's1', full_name: 'Kelly Démo', student_number: 'S001' },
  centre: { id: 'c1', name: 'Centre Test', phone: null },
  classes: [{ id: 'k1', name: 'A1 Matin', level: 'A1', teacher: 'Prof. Démo', start_date: '2026-11-01', end_date: '2027-02-01' }],
  attendance: { window_days: 60, sessions: 20, absences: 4, rate: 80, last_absences: [{ date: '2026-12-15', class: 'A1 Matin', status: 'absent' }] },
  grades: [{ assessment: 'Test 1', module: null, score: 15, max_score: 20, date: '2026-12-10', class: 'A1 Matin' }],
  assignments: [],
  exam_results: [],
  upcoming_exams: [],
  certificates: [],
  finance: null,
  alerts: [{ id: 'al1', absences: 3, window_days: 14, status: 'open', created_at: '2026-12-16T10:00:00Z', meeting: null }],
};
jest.mock('@/api/parents', () => ({
  ...jest.requireActual('@/api/parents'),
  myChildren: jest.fn(async () => [
    { link_id: 'l1', student_id: 's1', full_name: 'Kelly Démo', centre_id: 'c1', centre_name: 'Centre Test', relation: 'mother', sees_finance: true, classes: ['A1 Matin'], open_alerts: 1 },
  ]),
  childOverview: jest.fn(async () => mockOverview),
  requestMeeting: jest.fn(async () => 'task1'),
  studentGuardians: jest.fn(async () => ({ enabled: true, policy: 'all', minor: false, new_link_status: 'pending_consent', guardians: [] })),
  inviteGuardian: jest.fn(async () => ({ link_id: 'l2', status: 'pending_consent' })),
}));

describe('parent helpers', () => {
  it('parents need the module and a policy other than none', () => {
    expect(parentsAvailable(['parents'], 'minors')).toBe(true);
    expect(parentsAvailable(['parents'], 'none')).toBe(false);
    expect(parentsAvailable(['homework'], 'all')).toBe(false);
  });
  it('attendance tone and phone check', () => {
    expect(attendanceTone(90)).toBe('good');
    expect(attendanceTone(75)).toBe('warn');
    expect(attendanceTone(50)).toBe('bad');
    expect(attendanceTone(null)).toBeUndefined();
    expect(validPhone('690 00 01 11')).toBe(true);
    expect(validPhone('+237 690000111')).toBe(true);
    expect(validPhone('1234')).toBe(false);
  });
  it('a copy for a parent names the child and opens the child page', () => {
    const t = ((k: string) => k) as never;
    expect(notificationText(t, 'payment_overdue', { child_id: 's1', student: 'Kelly' })).toBe('Kelly · notif.payment_overdue');
    expect(notificationText(t, 'payment_overdue', {})).toBe('notif.payment_overdue');
    expect(notificationTarget('payment_overdue', 'c1', { child_id: 's1' })).toBe('/child/c1/s1');
    expect(notificationTarget('guardian_consent_request', 'c1', {})).toBe('/my-guardians');
    expect(notificationTarget('meeting_requested', 'c1', {})).toBe('/desk-tasks');
  });
});

describe('parent screens', () => {
  it('home lists the children with open alerts', async () => {
    await renderWithProviders(<ParentHome />);
    await waitFor(() => expect(screen.getByTestId('child-card-s1')).toBeTruthy());
    expect(screen.getByTestId('child-alerts-s1')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('child-card-s1'));
    expect(mockPush).toHaveBeenCalledWith('/child/c1/s1');
  });
  it('child overview hides finance when not allowed and sends a meeting request', async () => {
    await renderWithProviders(<ChildScreen />);
    await waitFor(() => expect(screen.getByTestId('child-attendance')).toBeTruthy());
    expect(screen.queryByTestId('child-balance')).toBeNull();
    await fireEvent.press(screen.getByTestId('request-meeting-al1'));
    await fireEvent.changeText(await screen.findByTestId('meeting-note'), 'Je passe mardi');
    await fireEvent.press(screen.getByTestId('meeting-submit'));
    await waitFor(() => expect(requestMeeting).toHaveBeenCalledWith('c1', 's1', 'Je passe mardi', 'al1'));
    await waitFor(() => expect(screen.getByTestId('meeting-sent')).toBeTruthy());
  });
  it('front desk links a parent by phone; adult student needs consent', async () => {
    await renderWithProviders(<GuardiansSection centreId="c1" studentId="s1" />);
    await waitFor(() => expect(screen.getByTestId('guardian-add')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('guardian-add'));
    await fireEvent.changeText(await screen.findByTestId('guardian-name'), 'Papa Démo');
    await fireEvent.changeText(screen.getByTestId('guardian-phone'), '690000222');
    await fireEvent.press(screen.getByTestId('guardian-save'));
    await waitFor(() =>
      expect(inviteGuardian).toHaveBeenCalledWith('c1', 's1', { fullName: 'Papa Démo', phone: '690000222', relation: 'mother', seesFinance: true }),
    );
    await waitFor(() => expect(screen.getByTestId('guardian-info')).toBeTruthy());
  });
});
