/** Scheduling (P2-9): rooms, time slots (batches), week timetable, conflicts (blocked, override with a reason). */
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { ScheduleSlot } from './types';

export interface Room {
  id: string;
  name: string;
  capacity: number | null;
  note: string | null;
}
export interface TimeSlot {
  id: string;
  name: string;
  weekdays: number[];
  start_time: string;
  end_time: string;
}
export interface Conflict {
  type: 'room' | 'teacher' | 'capacity' | 'unavailable' | 'absent';
  class_id?: string;
  session_id?: string;
  class_name?: string;
  room?: string;
  teacher?: string;
  capacity?: number;
  students?: number;
  /** one session: its date and times */
  date?: string;
  start?: string;
  end?: string;
  /** a course: the weekly slots outside the teacher's hours */
  slots?: { weekday: number; start: string; end: string }[];
}
/** Result of a scheduling write: saved, or the conflicts that block it (nothing saved). */
export type ScheduleResult = { conflicts: Conflict[] } | { id?: string; saved?: boolean; overridden?: boolean };
export function conflictsOf(r: ScheduleResult): Conflict[] | null {
  return 'conflicts' in r && r.conflicts?.length ? r.conflicts : null;
}

export async function listRooms(centreId: string): Promise<Room[]> {
  return unwrap(await supabase.from('rooms').select('id, name, capacity, note').eq('centre_id', centreId).is('deleted_at', null).order('name')) as Room[];
}
export async function saveRoom(centreId: string, name: string, capacity: number | null, id?: string) {
  return unwrap(await supabase.rpc('save_room', { p_centre: centreId, p_name: name, p_capacity: capacity as number, p_id: id as string })) as string;
}
export async function removeRoom(id: string) {
  unwrap(await supabase.rpc('remove_room', { p_id: id }));
}

export async function listTimeSlots(centreId: string): Promise<TimeSlot[]> {
  return unwrap(
    await supabase.from('time_slots').select('id, name, weekdays, start_time, end_time').eq('centre_id', centreId).is('deleted_at', null).order('start_time'),
  ) as TimeSlot[];
}
export async function saveTimeSlot(centreId: string, s: { name: string; weekdays: number[]; start: string; end: string }, id?: string) {
  return unwrap(
    await supabase.rpc('save_time_slot', { p_centre: centreId, p_name: s.name, p_weekdays: s.weekdays, p_start: s.start, p_end: s.end, p_id: id as string }),
  ) as string;
}
export async function removeTimeSlot(id: string) {
  unwrap(await supabase.rpc('remove_time_slot', { p_id: id }));
}

/** Room picker: every room of the centre for a course schedule, free rooms first. */
export interface RoomOption {
  id: string;
  name: string;
  capacity: number | null;
  note: string | null;
  students: number;
  state: 'free' | 'too_small' | 'busy';
  busy_with: { class_id: string; class_name: string; teacher: string | null; slots: ScheduleSlot[] }[];
}
export async function roomOptions(
  centreId: string,
  p: { classId?: string | null; schedule: ScheduleSlot[]; start?: string | null; end?: string | null; expected?: number | null },
): Promise<RoomOption[]> {
  return unwrap(
    await supabase.rpc('room_options', {
      p_centre: centreId,
      p_class: (p.classId ?? null) as string,
      p_schedule: p.schedule as never,
      p_start: (p.start || null) as string,
      p_end: (p.end || null) as string,
      p_expected: (p.expected ?? null) as number,
    }),
  ) as unknown as RoomOption[];
}

export interface RoomOverviewClass {
  id: string;
  name: string;
  level: string | null;
  teacher: string | null;
  schedule: ScheduleSlot[];
  start_date: string;
  end_date: string | null;
  students: number;
  running: boolean;
  over_capacity: boolean;
  clashes_with: string[];
}
export interface RoomOverview {
  date: string;
  rooms: (Room & { week_minutes: number; conflicts: number; classes: RoomOverviewClass[] })[];
  unassigned: RoomOverviewClass[];
}
export async function roomOverview(centreId: string): Promise<RoomOverview> {
  return unwrap(await supabase.rpc('room_overview', { p_centre: centreId })) as unknown as RoomOverview;
}

export interface NewClassInput {
  level_id: string;
  name: string;
  teacher_id?: string;
  room_id?: string;
  room?: string;
  time_slot_id?: string;
  schedule?: ScheduleSlot[];
  start_date: string;
  end_date: string;
  /** owner only: own price of the cohort (a value equal to the central price is not stored) */
  price_course?: number;
  price_book?: number;
}
export async function createClassChecked(centreId: string, c: NewClassInput, reason?: string): Promise<ScheduleResult> {
  return unwrap(await supabase.rpc('create_class', { p_centre: centreId, p_class: c as never, p_reason: reason as string })) as ScheduleResult;
}

export async function saveClassSchedule(
  classId: string,
  p: { schedule?: ScheduleSlot[]; room_id?: string | null; time_slot_id?: string | null; teacher_id?: string | null },
  reason?: string,
): Promise<ScheduleResult> {
  return unwrap(
    await supabase.rpc('save_class_schedule', {
      p_class: classId,
      p_schedule: (p.schedule ?? null) as never,
      p_room: (p.room_id ?? null) as string,
      p_slot: (p.time_slot_id ?? null) as string,
      p_teacher: (p.teacher_id ?? null) as string,
      p_reason: reason as string,
    }),
  ) as ScheduleResult;
}

export async function assignClassTeacher(classId: string, teacherId: string, previousTeacher?: string | null): Promise<ScheduleResult> {
  return unwrap(await supabase.rpc('assign_class_teacher', {
    p_class: classId,
    p_teacher: teacherId,
    p_expected_teacher: previousTeacher ?? undefined,
  })) as ScheduleResult;
}

export async function addPlannedSession(classId: string, date: string, start: string, end: string, roomId?: string): Promise<ScheduleResult> {
  return unwrap(await supabase.rpc('add_planned_session', {
    p_class: classId, p_date: date, p_start: start, p_end: end, p_room: roomId || undefined,
  })) as ScheduleResult;
}

export async function moveSession(
  sessionId: string,
  date: string,
  start: string,
  end: string,
  roomId?: string | null,
  reason?: string,
): Promise<ScheduleResult> {
  return unwrap(
    await supabase.rpc('move_session', {
      p_session: sessionId,
      p_date: date,
      p_start: start,
      p_end: end,
      p_room: (roomId ?? null) as string,
      p_reason: reason as string,
    }),
  ) as ScheduleResult;
}

export interface TimetableSession {
  id: string;
  class_id: string;
  class_name: string;
  date: string;
  start: string;
  end: string;
  kind: string;
  status: string;
  room_id: string | null;
  room: string | null;
  teacher_id: string | null;
  teacher: string | null;
  conflict: boolean;
  /** planning: active students, session topic and why the session is flagged */
  students?: number;
  topic?: string | null;
  conflict_types?: Conflict['type'][];
  /** round 4: a substitute gives this lesson instead of the class teacher */
  substitute?: boolean;
  class_teacher?: string | null;
  level_label?: string | null;
}
export interface Timetable {
  enabled: boolean;
  rooms_enabled: boolean;
  week_start: string;
  can_edit: boolean;
  rooms: { id: string; name: string; capacity: number | null }[];
  slots: { id: string; name: string; weekdays: number[]; start: string; end: string }[];
  sessions: TimetableSession[];
}
export async function weekTimetable(centreId: string, weekStart: string, roomId?: string | null, teacherId?: string | null): Promise<Timetable> {
  return unwrap(
    await supabase.rpc('week_timetable', {
      p_centre: centreId,
      p_week_start: weekStart,
      p_room: (roomId || null) as string,
      p_teacher: (teacherId || null) as string,
    }),
  ) as unknown as Timetable;
}

/** Monday of the week of an ISO date (YYYY-MM-DD), computed in UTC so the device time zone does not shift it. */
export function mondayOf(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - (dow - 1));
  return d.toISOString().slice(0, 10);
}
export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** Sessions of a week grouped per day (Monday first); days without sessions are left out. */
export function groupByDay(sessions: TimetableSession[]): { date: string; sessions: TimetableSession[] }[] {
  const m = new Map<string, TimetableSession[]>();
  for (const s of sessions) m.set(s.date, [...(m.get(s.date) ?? []), s]);
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, rows]) => ({ date, sessions: rows }));
}
/** Schedule rows of a time slot, the same shape a course stores. */
export function slotSchedule(s: Pick<TimeSlot, 'weekdays' | 'start_time' | 'end_time'>): ScheduleSlot[] {
  return [...s.weekdays].sort((a, b) => a - b).map((weekday) => ({ weekday, start: s.start_time.slice(0, 5), end: s.end_time.slice(0, 5) }));
}
