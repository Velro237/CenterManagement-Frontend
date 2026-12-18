import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { confirmAttendanceDraft, countChanges, repState, rosterWithDraft } from '@/api/classReps';
import { AttendanceWithDraft } from '@/features/classReps/AttendanceWithDraft';
import { RepSessionsCard } from '@/features/classReps/RepSessionsCard';
import { renderWithProviders } from './test-utils';

let mockRepsOn = true;
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: () => undefined }));
jest.mock('@/auth/AuthProvider', () => ({ useSetting: (k: string, d: unknown) => (k === 'use_class_reps' ? mockRepsOn : d) }));
jest.mock('@/api/classReps', () => ({
  ...jest.requireActual('@/api/classReps'),
  sessionDraft: jest.fn(async () => ({ id: 'd1', rows: { s1: 'present', s2: 'present' }, status: 'submitted', rep: 'Aïcha Démo', created_at: '2026-12-18T07:00:00Z', updated_at: '2026-12-18T07:05:00Z' })),
  confirmAttendanceDraft: jest.fn(async () => ({ saved: 2, changes: 1, status: 'edited' })),
  myRepSessions: jest.fn(async () => [
    { session_id: 'x1', class_id: 'k1', class_name: 'A1 Batch 1', date: '2026-12-18', start_time: '08:00:00', end_time: '10:00:00', kind: 'lesson', confirmed: false, draft: null },
    { session_id: 'x2', class_id: 'k1', class_name: 'A1 Batch 1', date: '2026-12-17', start_time: '08:00:00', end_time: '10:00:00', kind: 'lesson', confirmed: true, draft: 'confirmed' },
  ]),
}));

const roster = [
  { student_id: 's1', full_name: 'Aïcha Démo', status: null, note: null },
  { student_id: 's2', full_name: 'Paul Démo', status: null, note: null },
];

describe('class representatives', () => {
  beforeEach(() => {
    mockRepsOn = true;
  });
  it('counts corrections against the draft', () => {
    expect(countChanges({ s1: 'present', s2: 'present' }, [{ student_id: 's1', status: 'present' }, { student_id: 's2', status: 'absent' }])).toBe(1);
    expect(countChanges({ s1: 'present', s2: 'present' }, [{ student_id: 's1', status: 'present' }])).toBe(1);
    expect(countChanges({ s1: 'late' }, [{ student_id: 's1', status: 'late' }])).toBe(0);
  });
  it('pre-fills from an open draft only; recorded attendance wins', () => {
    const d = { id: 'd', rows: { s1: 'absent' as const, s2: 'present' as const }, status: 'submitted' as const, rep: 'x', created_at: '', updated_at: '' };
    const r = rosterWithDraft([{ ...roster[0], status: 'late' }, roster[1]], d);
    expect(r.map((x) => x.status)).toEqual(['late', 'present']);
    expect(rosterWithDraft(roster, { ...d, status: 'confirmed' })).toEqual(roster);
  });
  it('rep state: confirmed beats draft', () => {
    expect(repState({ confirmed: true, draft: 'submitted' })).toBe('confirmed');
    expect(repState({ confirmed: false, draft: 'rejected' })).toBe('rejected');
    expect(repState({ confirmed: false, draft: null })).toBe('todo');
  });
  it('teacher sees the draft banner and saving confirms the draft with the marks', async () => {
    const onSave = jest.fn();
    await renderWithProviders(<AttendanceWithDraft sessionId="sess" roster={roster} onSave={onSave} />);
    expect(await screen.findByTestId('draft-banner')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('att-s2-absent'));
    await fireEvent.press(screen.getByTestId('attendance-save'));
    await waitFor(() =>
      expect(confirmAttendanceDraft).toHaveBeenCalledWith('d1', [
        { student_id: 's1', status: 'present' },
        { student_id: 's2', status: 'absent' },
      ]),
    );
    expect(onSave).not.toHaveBeenCalled();
    expect(await screen.findByTestId('draft-result')).toHaveTextContent(/1 correction/);
  });
  it('switched off: no banner, plain save', async () => {
    mockRepsOn = false;
    const onSave = jest.fn(async () => undefined);
    await renderWithProviders(<AttendanceWithDraft sessionId="sess" roster={roster} onSave={onSave} />);
    expect(screen.queryByTestId('draft-banner')).toBeNull();
    await fireEvent.press(screen.getByTestId('attendance-all-present'));
    await fireEvent.press(screen.getByTestId('attendance-save'));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
  });
  it('rep card lists sessions; hidden when switched off', async () => {
    await renderWithProviders(<RepSessionsCard />);
    expect(await screen.findByTestId('rep-session-x1')).toHaveTextContent(/À faire/);
    expect(screen.getByTestId('rep-session-x2')).toHaveTextContent(/Confirmée/);
    mockRepsOn = false;
    await renderWithProviders(<RepSessionsCard />);
    expect(screen.queryByTestId('rep-card')).toBeNull();
  });
});
