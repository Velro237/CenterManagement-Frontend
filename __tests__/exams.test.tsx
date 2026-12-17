import { fireEvent, screen } from '@testing-library/react-native';
import { t } from 'i18next';
import React from 'react';

import { diffFields, registrationStatus, type ExamChange } from '@/api/exams';
import { ChangeCard } from '@/features/admin/ChangeReview';
import { validateExamSession } from '@/features/admin/ExamSessionForm';
import { notificationText } from '@/features/common/notificationText';
import { TargetExamCard } from '@/features/exams/TargetExamCard';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('registrationStatus', () => {
  const s = { registration_start: '2027-01-10', registration_end: '2027-02-10' };
  it('is not open before the start', () => expect(registrationStatus(s, '2027-01-09')).toBe('not_open'));
  it('is open inside the window', () => expect(registrationStatus(s, '2027-01-20')).toBe('open'));
  it('is closing in the last 3 days', () => {
    expect(registrationStatus(s, '2027-02-07')).toBe('closing');
    expect(registrationStatus(s, '2027-02-10')).toBe('closing');
  });
  it('is closed after the end', () => expect(registrationStatus(s, '2027-02-11')).toBe('closed'));
  it('treats unknown dates as open', () => expect(registrationStatus({ registration_start: null, registration_end: null }, '2027-01-01')).toBe('open'));
});

describe('validateExamSession', () => {
  const base = { provider: 'osd', level: 'B1', city: 'Yaoundé', exam_date: '2027-03-01', registration_start: '2027-01-01', registration_end: '2027-02-01', fee: 150000 };
  it('accepts a valid session', () => expect(validateExamSession(base)).toBeNull());
  it('rejects a bad date', () => expect(validateExamSession({ ...base, exam_date: '01/03/2027' })).toBe('admin.errors.date'));
  it('rejects registration after the exam', () => expect(validateExamSession({ ...base, registration_end: '2027-03-05' })).toBe('admin.errors.reg_after_exam'));
  it('rejects reversed registration dates', () => expect(validateExamSession({ ...base, registration_start: '2027-02-15' })).toBe('admin.errors.reg_order'));
  it('rejects a negative fee', () => expect(validateExamSession({ ...base, fee: -1 })).toBe('admin.errors.fee'));
});

const change: ExamChange = {
  id: 'c1',
  source_id: 's1',
  change_type: 'changed',
  session_id: 'x',
  payload: { provider: 'goethe', level: 'B1', city: 'Douala', venue: 'Salle B', exam_date: '2027-03-12', registration_start: null, registration_end: '2027-02-20', fee: 165000, currency: 'XAF' },
  previous: { provider: 'goethe', level: 'B1', city: 'Douala', venue: 'Salle A', exam_date: '2027-03-12', registration_start: null, registration_end: '2027-02-20', fee: 160000, currency: 'XAF' },
  created_at: '2026-12-17',
  source: { name: 'Goethe' },
};

describe('review diff', () => {
  it('lists only the changed fields', () => expect(diffFields(change.previous, change.payload)).toEqual(['venue', 'fee']));

  it('shows old → new values and approves', async () => {
    const onReview = jest.fn();
    await renderWithProviders(<ChangeCard c={change} onReview={onReview} />);
    expect(screen.getByTestId('diff-c1-fee')).toHaveTextContent('160 000 FCFA  →  165 000 FCFA');
    expect(screen.getByTestId('diff-c1-venue')).toHaveTextContent('Salle A  →  Salle B');
    expect(screen.queryByTestId('diff-c1-exam_date')).toBeNull();
    await fireEvent.press(screen.getByTestId('change-approve-c1'));
    expect(onReview).toHaveBeenCalledWith(true);
  });
});

describe('TargetExamCard', () => {
  it('shows the countdown and registration state', async () => {
    await renderWithProviders(
      <TargetExamCard
        target={{ session_id: 'x', level: 'B1', target_date: '2027-03-12', days_left: 85, provider: 'goethe', city: 'Douala', venue: null, registration_start: '2026-12-15', registration_end: '2027-02-20', fee: 160000, registration_status: 'open', session_status: 'published' }}
      />,
    );
    expect(screen.getByTestId('target-countdown')).toHaveTextContent('J-85');
    expect(screen.getByText('Objectif : Goethe B1')).toBeTruthy();
    expect(screen.getByText('Inscriptions ouvertes')).toBeTruthy();
  });
});

describe('notificationText', () => {
  it('formats exam reminders in French', () => {
    const txt = notificationText(t, 'exam_registration_closing', { provider: 'ecl', level: 'B1', registration_end: '2027-01-06', days_left: 3 });
    expect(txt).toBe('Plus que 3 jour(s) pour vous inscrire : ECL B1 (clôture le 06/01/2027)');
  });
  it('falls back to the type for unknown notifications', () => expect(notificationText(t, 'unknown_kind', {})).toBe('unknown_kind'));
});
