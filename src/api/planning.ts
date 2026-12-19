/** Planning: staff availability and absences, course plan (modules / textbook lessons) with forecast, student and teacher views. */
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { ScheduleSlot } from './types';

// ---------------------------------------------------------------------------------------------
// Availability
// ---------------------------------------------------------------------------------------------
export interface Window {
  weekday: number;
  start: string;
  end: string;
}
export interface Absence {
  id: string;
  from: string;
  to: string;
  start: string | null;
  end: string | null;
  reason: string | null;
  sessions?: number;
}
export interface MyAvailability {
  profile_id: string;
  name: string;
  windows: Window[];
  absences: Absence[];
  busy: (Window & { class_name: string })[];
}
export interface AffectedSession {
  session_id: string;
  class_id: string;
  class_name: string;
  date: string;
  start: string;
  end: string;
}

export async function myAvailability(centreId: string, profileId?: string | null): Promise<MyAvailability> {
  return unwrap(await supabase.rpc('my_availability', { p_centre: centreId, p_profile: (profileId || null) as string })) as unknown as MyAvailability;
}
export async function saveAvailability(centreId: string, windows: Window[], profileId?: string | null): Promise<number> {
  return unwrap(
    await supabase.rpc('save_availability', { p_centre: centreId, p_windows: windows as never, p_profile: (profileId || null) as string }),
  ) as number;
}
export async function addAbsence(
  centreId: string,
  a: { from: string; to: string; reason?: string; start?: string | null; end?: string | null },
  profileId?: string | null,
): Promise<{ id: string; affected_sessions: AffectedSession[] }> {
  return unwrap(
    await supabase.rpc('add_absence', {
      p_centre: centreId,
      p_from: a.from,
      p_to: a.to,
      p_reason: (a.reason || null) as string,
      p_start: (a.start || null) as string,
      p_end: (a.end || null) as string,
      p_profile: (profileId || null) as string,
    }),
  ) as unknown as { id: string; affected_sessions: AffectedSession[] };
}
export async function removeAbsence(id: string) {
  unwrap(await supabase.rpc('remove_absence', { p_id: id }));
}

export interface AvailabilityPerson {
  profile_id: string;
  name: string;
  role: string;
  windows: Window[];
  absences: Absence[];
  classes: number;
  week_minutes: number;
  uncovered: number;
}
export async function availabilityOverview(centreId: string, weekStart?: string): Promise<{ week_start: string; people: AvailabilityPerson[] }> {
  return unwrap(
    await supabase.rpc('availability_overview', { p_centre: centreId, p_week_start: (weekStart || null) as string }),
  ) as unknown as { week_start: string; people: AvailabilityPerson[] };
}

export interface FreeResources {
  rooms: { id: string; name: string; capacity: number | null; busy_with: string | null }[];
  teachers: { id: string; name: string; role: string; state: 'free' | 'busy' | 'absent' | 'unavailable' }[];
}
export async function availableResources(centreId: string, date: string, start: string, end: string): Promise<FreeResources> {
  return unwrap(
    await supabase.rpc('available_resources', { p_centre: centreId, p_date: date, p_start: start, p_end: end }),
  ) as unknown as FreeResources;
}

// ---------------------------------------------------------------------------------------------
// Course plan
// ---------------------------------------------------------------------------------------------
export type PlanKind = 'module' | 'lesson' | 'revision' | 'test';
export const PLAN_KINDS: PlanKind[] = ['module', 'lesson', 'revision', 'test'];
export interface PlanItem {
  id: string;
  sort: number;
  title: string;
  kind: PlanKind;
  minutes: number;
  textbook_lesson_id: string | null;
  note: string | null;
  done_on: string | null;
  planned_from: string | null;
  planned_to: string | null;
  fits: boolean;
}
export interface PlanSummary {
  needed_minutes: number;
  done_minutes: number;
  remaining_minutes: number;
  open_items: number;
  available_minutes: number;
  sessions_left: number;
  buffer_minutes: number;
  on_track: boolean;
  projected_finish: string | null;
  end_date: string | null;
  minutes_per_session_needed: number | null;
}
export interface ClassPlan {
  class: { id: string; name: string; start_date: string; end_date: string | null; centre_id: string; students: number };
  can_edit: boolean;
  items: PlanItem[];
  upcoming: { session_id: string | null; date: string; start: string; end: string; items: string[] }[];
  summary: PlanSummary;
}
export async function classPlan(classId: string): Promise<ClassPlan> {
  return unwrap(await supabase.rpc('class_plan', { p_class: classId })) as unknown as ClassPlan;
}
export async function savePlanItem(
  classId: string,
  item: { id?: string; title: string; kind: PlanKind; minutes: number; note?: string | null; textbook_lesson_id?: string | null },
): Promise<string> {
  return unwrap(await supabase.rpc('save_plan_item', { p_class: classId, p_item: item as never })) as string;
}
export async function removePlanItem(id: string) {
  unwrap(await supabase.rpc('remove_plan_item', { p_id: id }));
}
export async function reorderPlanItems(classId: string, ids: string[]) {
  unwrap(await supabase.rpc('reorder_plan_items', { p_class: classId, p_ids: ids }));
}
export async function setPlanItemDone(id: string, done: boolean) {
  unwrap(await supabase.rpc('set_plan_item_done', { p_id: id, p_done: done }));
}
export async function importTextbookPlan(classId: string, textbookId: string, minutesPerLesson: number): Promise<number> {
  return unwrap(
    await supabase.rpc('import_textbook_plan', { p_class: classId, p_textbook: textbookId, p_minutes_per_lesson: minutesPerLesson }),
  ) as number;
}

// ---------------------------------------------------------------------------------------------
// Views per role
// ---------------------------------------------------------------------------------------------
export interface MySession {
  id: string;
  class_id: string;
  class_name: string;
  date: string;
  start: string;
  end: string;
  kind: 'lesson' | 'practice';
  status: 'scheduled' | 'held' | 'cancelled';
  room: string | null;
  teacher: string | null;
  topic: string | null;
  planned: string | null;
  level_label: string | null;
}
export interface MySchedule {
  today: string;
  now: string;
  from: string;
  days: number;
  sessions: MySession[];
}
export async function mySchedule(centreId: string, opts: { from?: string; days?: number; studentId?: string | null } = {}): Promise<MySchedule> {
  return unwrap(
    await supabase.rpc('my_schedule', {
      p_centre: centreId,
      p_from: (opts.from || null) as string,
      p_days: opts.days ?? 7,
      p_student: (opts.studentId || null) as string,
    }),
  ) as unknown as MySchedule;
}

export interface TeachingClass {
  id: string;
  name: string;
  role: 'teacher' | 'tutor';
  level_label: string | null;
  schedule: ScheduleSlot[];
  start_date: string;
  end_date: string | null;
  room: string | null;
  capacity: number | null;
  students: number;
  next: { date: string; start: string; end: string } | null;
  plan: { has_plan: false } | { has_plan: true; items: number; items_done: number; buffer_minutes: number; on_track: boolean };
}
export interface TeacherPlanning {
  week_start: string;
  classes: TeachingClass[];
  week_minutes: number;
  week_sessions: number;
  students_total: number;
  has_hours: boolean;
  absences: number;
}
export async function teacherPlanning(centreId: string, profileId?: string | null): Promise<TeacherPlanning> {
  return unwrap(
    await supabase.rpc('teacher_planning', { p_centre: centreId, p_profile: (profileId || null) as string }),
  ) as unknown as TeacherPlanning;
}

// ---------------------------------------------------------------------------------------------
// Helpers (pure, tested)
// ---------------------------------------------------------------------------------------------
/** "2 h 30", "45 min", "−10 h" */
export function formatMinutes(min: number): string {
  const sign = min < 0 ? '−' : '';
  const m = Math.abs(Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${sign}${r} min`;
  return r === 0 ? `${sign}${h} h` : `${sign}${h} h ${String(r).padStart(2, '0')}`;
}

/** The session happening now or the next one still to come (cancelled ones skipped). */
export function currentOrNext(s: MySchedule): { session: MySession; now: boolean } | null {
  for (const x of s.sessions) {
    if (x.status === 'cancelled') continue;
    if (x.date < s.today) continue;
    if (x.date === s.today && x.end <= s.now) continue;
    return { session: x, now: x.date === s.today && x.start <= s.now };
  }
  return null;
}

/** Weekly windows grouped per weekday (1 = Monday). */
export function windowsByDay(windows: Window[]): Record<number, Window[]> {
  const out: Record<number, Window[]> = {};
  for (const w of windows) (out[w.weekday] ??= []).push(w);
  for (const k of Object.keys(out)) out[Number(k)].sort((a, b) => a.start.localeCompare(b.start));
  return out;
}

/** "HH:MM" check */
export function isTime(v: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

/** Validates weekly windows before saving: times, end after start, no overlap on a day. Returns an error key or null. */
export function checkWindows(windows: Window[]): string | null {
  for (const w of windows) {
    if (!isTime(w.start) || !isTime(w.end)) return 'planning.err_time';
    if (w.end <= w.start) return 'planning.err_order';
  }
  const days = windowsByDay(windows);
  for (const list of Object.values(days)) for (let i = 1; i < list.length; i++) if (list[i].start < list[i - 1].end) return 'planning.err_overlap';
  return null;
}
