import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { AttendanceSheet } from '@/features/teacher/AttendanceSheet';
import { renderWithProviders } from './test-utils';

const roster = [
  { student_id: 's1', full_name: 'Amina Bello', status: null, note: null },
  { student_id: 's2', full_name: 'Brice Kamga', status: 'absent' as const, note: null },
  { student_id: 's3', full_name: 'Cédric Owona', status: null, note: null },
];

describe('AttendanceSheet', () => {
  it('shows how many students are not yet marked', async () => {
    await renderWithProviders(<AttendanceSheet roster={roster} onSave={jest.fn()} />);
    expect(screen.getByTestId('attendance-unmarked')).toHaveTextContent('2 non marqués');
  });

  it('marks one student per tap and saves only marked students', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(<AttendanceSheet roster={roster} onSave={onSave} />);
    await fireEvent.press(screen.getByTestId('att-s1-late'));
    await fireEvent.press(screen.getByTestId('attendance-save'));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith([
        { student_id: 's1', status: 'late' },
        { student_id: 's2', status: 'absent' },
      ]),
    );
    expect(await screen.findByTestId('attendance-saved')).toHaveTextContent(/Appel enregistré \(2\)/);
  });

  it('"all present" marks everyone present', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(<AttendanceSheet roster={roster} onSave={onSave} />);
    await fireEvent.press(screen.getByTestId('attendance-all-present'));
    expect(screen.getByTestId('attendance-unmarked')).toHaveTextContent('0 non marqués');
    await fireEvent.press(screen.getByTestId('attendance-save'));
    await waitFor(() => expect(onSave.mock.calls[0][0]).toHaveLength(3));
    expect(onSave.mock.calls[0][0].every((r: { status: string }) => r.status === 'present')).toBe(true);
  });
});
