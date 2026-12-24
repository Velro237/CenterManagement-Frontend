import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { addDays, conflictsOf, groupByDay, mondayOf, slotSchedule, type TimetableSession } from '@/api/scheduling';
import { teacherOptionText } from '@/features/scheduling/TeacherPicker';
import { ConflictDialog } from '@/features/scheduling/ConflictDialog';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const s = (id: string, date: string, start: string): TimetableSession => ({
  id,
  class_id: 'c',
  class_name: id,
  date,
  start,
  end: '10:00',
  kind: 'lesson',
  status: 'scheduled',
  room_id: null,
  room: null,
  teacher_id: null,
  teacher: null,
  conflict: false,
});

describe('scheduling', () => {
  it('finds the Monday of a week and steps weeks', () => {
    expect(mondayOf('2026-12-18')).toBe('2026-12-14');
    expect(mondayOf('2026-12-20')).toBe('2026-12-14');
    expect(mondayOf('2026-12-14')).toBe('2026-12-14');
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
  });
  it('groups sessions per day, in order', () => {
    const g = groupByDay([s('b', '2026-12-16', '08:00'), s('a', '2026-12-14', '08:00'), s('c', '2026-12-16', '11:00')]);
    expect(g.map((d) => [d.date, d.sessions.map((x) => x.id)])).toEqual([
      ['2026-12-14', ['a']],
      ['2026-12-16', ['b', 'c']],
    ]);
  });
  it('turns a time slot into a course schedule', () => {
    expect(slotSchedule({ weekdays: [3, 1], start_time: '08:00:00', end_time: '10:30:00' })).toEqual([
      { weekday: 1, start: '08:00', end: '10:30' },
      { weekday: 3, start: '08:00', end: '10:30' },
    ]);
  });
  it('tells a saved write from a blocked one', () => {
    expect(conflictsOf({ id: 'x', overridden: false })).toBeNull();
    expect(conflictsOf({ conflicts: [] })).toBeNull();
    expect(conflictsOf({ conflicts: [{ type: 'room', room: 'Salle 1', class_name: 'A1' }] })).toHaveLength(1);
  });
  it('conflict dialog lists conflicts and needs a reason to override', async () => {
    const onOverride = jest.fn(async () => undefined);
    await renderWithProviders(
      <ConflictDialog
        conflicts={[
          { type: 'room', room: 'Salle 1', class_name: 'A1 Batch 1' },
          { type: 'capacity', room: 'Salle 3', capacity: 15, students: 20 },
        ]}
        onCancel={() => undefined}
        onOverride={onOverride}
      />,
    );
    expect(screen.getByTestId('conflict-room')).toHaveTextContent(/Salle 1/);
    expect(screen.getByTestId('conflict-capacity')).toHaveTextContent(/15/);
    fireEvent.press(screen.getByTestId('conflict-override'));
    expect(onOverride).not.toHaveBeenCalled();
    fireEvent.changeText(screen.getByTestId('conflict-reason'), 'Cours de rattrapage');
    await waitFor(() => expect(screen.getByTestId('conflict-override')).toBeEnabled());
    fireEvent.press(screen.getByTestId('conflict-override'));
    await waitFor(() => expect(onOverride).toHaveBeenCalledWith('Cours de rattrapage'));
  });

  it('a double booking is explained but cannot be saved', async () => {
    await renderWithProviders(
      <ConflictDialog conflicts={[{ type: 'teacher', teacher: 'Prof. A', class_name: 'A1', centre: 'Filiale 2' }]} canOverride={false} onCancel={() => undefined} onOverride={jest.fn()} />,
    );
    expect(screen.getByTestId('conflict-teacher')).toHaveTextContent(/A1 · Filiale 2/);
    expect(screen.getByTestId('conflict-blocked')).toBeTruthy();
    expect(screen.queryByTestId('conflict-reason')).toBeNull();
    expect(screen.queryByTestId('conflict-override')).toBeNull();
  });

  it('a teacher shows state, agreed hours, lessons and the end of the contract', () => {
    const t = ((k: string, o?: Record<string, unknown>) => `${k}${o ? JSON.stringify(o) : ''}`) as never;
    const text = teacherOptionText(t, {
      id: 't', name: 'Prof. A', avatar_path: null, state: 'busy',
      conflicts: [{ type: 'teacher', class_name: 'B1', slots: [{ weekday: 1, start: '08:00', end: '10:00' }] }],
      hours: [{ weekday: 2, start: '09:00', end: '12:00' }], courses: [{ id: 'c', name: 'B1', schedule: [{ weekday: 1, start: '08:00', end: '10:00' }], start_date: '2026-01-01', end_date: '2026-03-01', centre: null }],
      week_minutes: 120, contract_end: '2026-02-01', absences: [],
    });
    expect(text).toContain('teachers.busy_with');
    expect(text).toMatch(/teachers.hours: \S+ 09:00–12:00/);
    expect(text).toMatch(/teachers.lessons: B1 \S+ 08:00–10:00/);
    expect(text).toContain('teachers.contract_end');
    expect(text).not.toContain('teachers.absent');
  });
});
