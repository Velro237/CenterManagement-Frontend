import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { changeLanguage, t as i18nT } from 'i18next';
import React from 'react';

import { checkWindows, currentOrNext, formatMinutes, type ClassPlan, type MySchedule, type TeacherPlanning } from '@/api/planning';
import { conflictLine } from '@/features/scheduling/ConflictDialog';
import { notificationTarget, notificationText } from '@/features/common/notificationText';
import { MyScheduleCard } from '@/features/planning/MyScheduleCard';
import { TeachingPlanCard } from '@/features/planning/TeachingPlanCard';
import { renderWithProviders } from './test-utils';

const mockSchedule = jest.fn();
const mockTeacher = jest.fn();
const mockPlan = jest.fn();
const mockDone = jest.fn();
const mockPush = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/auth/AuthProvider', () => ({ useActive: () => ({ centreId: 'c1', role: 'teacher' }) }));
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a) },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ classId: 'k1' }),
}));
jest.mock('@/api/planning', () => ({
  ...jest.requireActual('@/api/planning'),
  mySchedule: (...a: unknown[]) => mockSchedule(...a),
  teacherPlanning: (...a: unknown[]) => mockTeacher(...a),
  classPlan: (...a: unknown[]) => mockPlan(...a),
  setPlanItemDone: (...a: unknown[]) => mockDone(...a),
}));

const sched = (over: Partial<MySchedule> = {}): MySchedule => ({
  today: '2026-12-21',
  now: '09:15',
  from: '2026-12-21',
  days: 7,
  sessions: [
    { id: 's0', class_id: 'k1', class_name: 'A1 Batch 1', date: '2026-12-21', start: '08:00', end: '09:00', kind: 'lesson', status: 'held', room: 'Salle 1', teacher: 'Prof. Abena', topic: null, planned: null, level_label: 'A1' },
    { id: 's1', class_id: 'k1', class_name: 'A1 Batch 1', date: '2026-12-21', start: '10:00', end: '11:30', kind: 'lesson', status: 'scheduled', room: 'A10', teacher: 'Prof. Abena', topic: null, planned: 'Menschen A1 · L3', level_label: 'A1' },
    { id: 's2', class_id: 'k1', class_name: 'A1 Batch 1', date: '2026-12-21', start: '15:00', end: '16:00', kind: 'practice', status: 'cancelled', room: 'A10', teacher: 'Tuteur', topic: null, planned: null, level_label: 'A1' },
  ],
  ...over,
});

describe('planning helpers', () => {
  beforeAll(() => changeLanguage('de'));

  it('formats minutes as hours', () => {
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(150)).toBe('2 h 30');
    expect(formatMinutes(600)).toBe('10 h');
    expect(formatMinutes(-600)).toBe('−10 h');
  });
  it('finds the session now or next, skipping past and cancelled ones', () => {
    expect(currentOrNext(sched())).toMatchObject({ session: { id: 's1' }, now: false });
    expect(currentOrNext(sched({ now: '10:30' }))).toMatchObject({ session: { id: 's1' }, now: true });
    expect(currentOrNext(sched({ now: '12:00' }))).toBeNull();
  });
  it('checks weekly hours', () => {
    expect(checkWindows([{ weekday: 1, start: '08:00', end: '12:00' }, { weekday: 1, start: '13:00', end: '17:00' }])).toBeNull();
    expect(checkWindows([{ weekday: 1, start: '8:00', end: '12:00' }])).toBe('planning.err_time');
    expect(checkWindows([{ weekday: 1, start: '12:00', end: '08:00' }])).toBe('planning.err_order');
    expect(checkWindows([{ weekday: 2, start: '08:00', end: '12:00' }, { weekday: 2, start: '11:00', end: '14:00' }])).toBe('planning.err_overlap');
  });
  it('explains the new conflicts and the absence notification', () => {
    expect(conflictLine(i18nT, { type: 'unavailable', teacher: 'Prof. Abena' })).toMatch(/Prof. Abena.*nicht verfügbar/);
    expect(conflictLine(i18nT, { type: 'absent', teacher: 'Prof. Biyong' })).toMatch(/abwesend/);
    expect(notificationText(i18nT, 'teacher_absent', { teacher: 'Prof. Biyong', from: '2026-12-23', to: '2026-12-23', sessions: 3 })).toMatch(/3 Termin/);
    expect(notificationTarget('teacher_absent', 'c1', {})).toBe('/availability');
  });
});

describe('student timetable card', () => {
  beforeAll(() => changeLanguage('de'));
  beforeEach(() => mockSchedule.mockReset());

  it('shows "today 10:00 in A10" with teacher, planned lesson and a cancelled session', async () => {
    mockSchedule.mockResolvedValue(sched());
    await renderWithProviders(<MyScheduleCard centreId="c1" />);
    await waitFor(() => expect(screen.getByTestId('my-schedule-time')).toHaveTextContent('Heute 10:00–11:30'));
    expect(screen.getByTestId('my-schedule-line')).toHaveTextContent(/A1 Batch 1 · in A10 · bei Prof. Abena/);
    expect(screen.getByTestId('my-schedule-topic')).toHaveTextContent(/Menschen A1 · L3/);
    expect(screen.getByTestId('my-schedule-cancelled-s2')).toHaveTextContent(/Fällt aus/);
    expect(mockSchedule).toHaveBeenCalledWith('c1', { days: 7, studentId: undefined });
  });
  it('parent view asks for the child', async () => {
    mockSchedule.mockResolvedValue(sched({ sessions: [] }));
    await renderWithProviders(<MyScheduleCard centreId="c1" studentId="kid" />);
    await waitFor(() => expect(screen.getByTestId('my-schedule-empty')).toBeTruthy());
    expect(mockSchedule).toHaveBeenCalledWith('c1', { days: 7, studentId: 'kid' });
  });
});

describe('teacher planning card', () => {
  beforeAll(() => changeLanguage('de'));
  it('lists courses with students, seats and plan status', async () => {
    const d: TeacherPlanning = {
      week_start: '2026-12-21',
      week_minutes: 2250,
      week_sessions: 15,
      students_total: 32,
      has_hours: false,
      absences: 0,
      classes: [
        { id: 'a', name: 'A1 Batch 1', role: 'teacher', level_label: 'A1', schedule: [], start_date: '2026-11-04', end_date: '2027-01-28', room: 'Salle 1', capacity: 22, students: 20,
          next: { date: '2026-12-21', start: '08:00', end: '10:30' }, plan: { has_plan: true, items: 7, items_done: 2, buffer_minutes: 1500, on_track: true } },
        { id: 'b', name: 'B1 Classe 3', role: 'teacher', level_label: 'B1', schedule: [], start_date: '2026-10-20', end_date: '2027-01-13', room: 'Salle 5', capacity: 15, students: 12,
          next: null, plan: { has_plan: true, items: 4, items_done: 1, buffer_minutes: -600, on_track: false } },
      ],
    };
    mockTeacher.mockResolvedValue(d);
    await renderWithProviders(<TeachingPlanCard />);
    await waitFor(() => expect(screen.getByTestId('tp-class-a')).toBeTruthy());
    expect(screen.getByTestId('tp-class-a')).toHaveTextContent(/20\/22 Plätze.*Im Zeitplan · 25 h Puffer.*2\/7 erledigt/);
    expect(screen.getByTestId('tp-class-b')).toHaveTextContent(/Zeit reicht nicht · 10 h fehlen/);
    expect(screen.getByTestId('tp-no-hours')).toBeTruthy();
    fireEvent.press(screen.getByTestId('tp-class-b'));
    expect(mockPush).toHaveBeenCalledWith('/class/b');
  });
});

describe('course plan screen', () => {
  beforeAll(() => changeLanguage('de'));
  it('shows the forecast and ticks off a lesson', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const CoursePlanScreen = require('@/app/plan/[classId]').default;
    const plan: ClassPlan = {
      class: { id: 'k1', name: 'B1 Classe 3', start_date: '2026-10-20', end_date: '2027-01-13', centre_id: 'c1', students: 12 },
      can_edit: true,
      items: [
        { id: 'i1', sort: 1, title: 'Menschen B1 · L1', kind: 'lesson', minutes: 900, textbook_lesson_id: null, note: null, done_on: '2026-11-19', planned_from: null, planned_to: null, fits: true },
        { id: 'i2', sort: 2, title: 'Menschen B1 · L2', kind: 'lesson', minutes: 1100, textbook_lesson_id: null, note: null, done_on: null, planned_from: '2026-12-21', planned_to: '2026-12-28', fits: true },
        { id: 'i4', sort: 4, title: 'Menschen B1 · L4', kind: 'lesson', minutes: 1100, textbook_lesson_id: null, note: null, done_on: null, planned_from: '2027-01-08', planned_to: '2027-01-13', fits: false },
      ],
      upcoming: [{ session_id: 'x', date: '2026-12-21', start: '11:00', end: '13:30', items: ['Menschen B1 · L2'] }],
      summary: { needed_minutes: 3100, done_minutes: 900, remaining_minutes: 2200, open_items: 2, available_minutes: 1600, sessions_left: 11, buffer_minutes: -600,
        on_track: false, projected_finish: '2027-01-13', end_date: '2027-01-13', minutes_per_session_needed: 200 },
    };
    mockPlan.mockResolvedValue(plan);
    mockDone.mockResolvedValue(undefined);
    await renderWithProviders(<CoursePlanScreen />);
    await waitFor(() => expect(screen.getByTestId('plan-forecast')).toHaveTextContent(/Die Zeit reicht nicht.*Es fehlen 10 h/));
    expect(screen.getByTestId('plan-per-session')).toHaveTextContent(/3 h 20/);
    expect(screen.getByTestId('plan-item-i4')).toHaveTextContent(/Passt nicht mehr/);
    expect(screen.getByTestId('plan-item-i2')).toHaveTextContent(/Geplant 21\.12\.2026 – 28\.12\.2026|Geplant/);
    fireEvent.press(screen.getByTestId('plan-done-i2'));
    await waitFor(() => expect(mockDone).toHaveBeenCalledWith('i2', true));
  });
});
