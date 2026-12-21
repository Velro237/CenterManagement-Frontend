/** Rentrées: batches per level (planned by the owner / branch manager), registration and waiting list (front desk), student and guardian view. */
import type { TFunction } from 'i18next';

import { PAGE_SIZE } from '@/config';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { ClassRow, ScheduleSlot } from './types';
import type { ScheduleResult } from './scheduling';

export type BatchState = 'open' | 'few' | 'full' | 'closed';

export interface Batch {
  id: string;
  name: string;
  intake_label: string | null;
  level_id: string;
  start_date: string;
  end_date: string;
  days_to_start: number;
  schedule: ScheduleSlot[];
  slot: string | null;
  room: string | null;
  teacher: string | null;
  capacity: number | null;
  enrolled: number;
  free: number | null;
  waiting: number;
  registration: 'open' | 'closed';
  state: BatchState;
}

export interface IntakeLevel {
  level_id: string;
  label: string;
  name: string;
  language: string;
  duration_weeks: number;
  next_start: string | null;
  running: number;
  waiting: number;
  waiting_any_batch: number;
  suggested_start: string;
  batches: Batch[];
}

export interface WaitEntry {
  id: string;
  level_id: string;
  level: string;
  class_id: string | null;
  class_name: string | null;
  class_start: string | null;
  student_id: string | null;
  name: string;
  phone: string | null;
  prospect: boolean;
  source: 'desk' | 'student' | 'parent';
  note: string | null;
  created_at: string;
  position: number;
}

export interface IntakeBoard {
  today: string;
  can_plan: boolean;
  levels: IntakeLevel[];
  waitlist: WaitEntry[];
  totals: { batches: number; starting_14d: number; seats_free: number; enrolled: number; waiting: number };
}

export async function upcomingIntakes(centreId: string, levelId?: string | null): Promise<IntakeBoard> {
  return unwrap(await supabase.rpc('upcoming_intakes', { p_centre: centreId, p_level: (levelId || null) as string })) as unknown as IntakeBoard;
}

export type CohortView = 'upcoming' | 'running' | 'history';

export async function listCohorts(
  centreId: string,
  filters: { view: Exclude<CohortView, 'upcoming'>; today: string; levelIds: string[] | null; search: string; year: string; page: number },
): Promise<{ rows: ClassRow[]; more: boolean }> {
  if (filters.levelIds?.length === 0) return { rows: [], more: false };
  let query = supabase.from('classes')
    .select('id, name, centre_id, level_id, room, teacher_id, start_date, end_date, schedule, status, level:levels(code, name, language, level_key), teacher:profiles!classes_teacher_id_fkey(full_name), enrolments(count)')
    .eq('centre_id', centreId).is('deleted_at', null);
  if (filters.view === 'history') {
    query = query.or('end_date.lt.' + filters.today + ',status.eq.finished').order('end_date', { ascending: false });
  } else {
    query = query.lte('start_date', filters.today).or('end_date.gte.' + filters.today + ',end_date.is.null')
      .neq('status', 'finished').order('start_date', { ascending: false });
  }
  if (filters.levelIds) query = query.in('level_id', filters.levelIds);
  if (filters.search) query = query.ilike('name', '%' + filters.search.replace(/[\\%_]/g, (character) => '\\' + character) + '%');
  if (/^[12]\d{3}$/.test(filters.year)) {
    query = query.gte('start_date', filters.year + '-01-01').lte('start_date', filters.year + '-12-31');
  }
  const start = filters.page * PAGE_SIZE;
  const rows = unwrap(await query.order('id').range(start, start + PAGE_SIZE)) as unknown as ClassRow[];
  return { rows: rows.slice(0, PAGE_SIZE), more: rows.length > PAGE_SIZE };
}

export interface PlanIntakeInput {
  level_id: string;
  start_date: string;
  end_date?: string;
  name?: string;
  intake_label?: string;
  capacity?: number;
  teacher_id?: string;
  room_id?: string;
  room?: string;
  time_slot_id?: string;
  schedule?: ScheduleSlot[];
}
export async function planIntake(centreId: string, c: PlanIntakeInput, reason?: string): Promise<ScheduleResult & { name?: string }> {
  return unwrap(await supabase.rpc('plan_intake', { p_centre: centreId, p_class: c as never, p_reason: reason as string })) as ScheduleResult & { name?: string };
}

export async function setIntake(classId: string, p: { capacity?: number | null; registration?: 'open' | 'closed' | null; label?: string | null }): Promise<Batch> {
  return unwrap(
    await supabase.rpc('set_intake', {
      p_class: classId,
      p_capacity: (p.capacity ?? null) as number,
      p_registration: (p.registration ?? null) as string,
      p_label: (p.label ?? null) as string,
    }),
  ) as unknown as Batch;
}

export type RegisterResult =
  | { waitlisted: false; enrolment_id: string; batch: Batch }
  | { waitlisted: true; request_id: string; position: number; reason: 'full' | 'closed' };
export async function intakeRegister(classId: string, studentId: string): Promise<RegisterResult> {
  return unwrap(await supabase.rpc('intake_register', { p_class: classId, p_student: studentId, p_create_fees: true })) as unknown as RegisterResult;
}

export async function addToWaitlist(
  centreId: string,
  levelId: string,
  p: { classId?: string | null; studentId?: string | null; name?: string; phone?: string; note?: string },
): Promise<{ id: string; existing: boolean }> {
  return unwrap(
    await supabase.rpc('add_to_waitlist', {
      p_centre: centreId,
      p_level: levelId,
      p_class: (p.classId || null) as string,
      p_student: (p.studentId || null) as string,
      p_name: (p.name || null) as string,
      p_phone: (p.phone || null) as string,
      p_note: (p.note || null) as string,
    }),
  ) as { id: string; existing: boolean };
}

export async function waitlistEnrol(requestId: string, classId: string, studentId?: string | null): Promise<{ enrolment_id: string; student_id: string }> {
  return unwrap(
    await supabase.rpc('waitlist_enrol', { p_request: requestId, p_class: classId, p_student: (studentId || null) as string, p_create_fees: true }),
  ) as { enrolment_id: string; student_id: string };
}

export async function cancelIntakeRequest(requestId: string, reason?: string): Promise<void> {
  unwrap(await supabase.rpc('cancel_intake_request', { p_request: requestId, p_reason: (reason || null) as string }));
}

export interface MyBatch {
  id: string;
  name: string;
  intake_label: string | null;
  start_date: string;
  end_date: string;
  days_to_start: number;
  schedule: ScheduleSlot[];
  slot: string | null;
  room: string | null;
  teacher: string | null;
  state: BatchState;
  enrolled: boolean;
  requested: boolean;
}
export interface MyIntakes {
  today: string;
  next_level: { id: string; label: string; name: string } | null;
  batches: MyBatch[];
  other_levels: { level_id: string; label: string; next_start: string }[];
  requests: { id: string; level: string; class_id: string | null; class_name: string | null; start_date: string | null; status: 'waiting' | 'enrolled' | 'cancelled'; created_at: string }[];
}
export async function myIntakes(centreId: string, studentId?: string | null): Promise<MyIntakes> {
  return unwrap(await supabase.rpc('my_intakes', { p_centre: centreId, p_student: (studentId || null) as string })) as unknown as MyIntakes;
}
export async function requestIntake(classId: string, studentId?: string | null, note?: string): Promise<{ id: string }> {
  return unwrap(await supabase.rpc('request_intake', { p_class: classId, p_student: (studentId || null) as string, p_note: (note || null) as string })) as {
    id: string;
  };
}

/** Seats line: "12 / 20 · 8 free" (no capacity → "12 registered"). */
export function seatsText(t: TFunction, b: Pick<Batch, 'enrolled' | 'capacity' | 'free'>): string {
  if (b.capacity == null) return t('intake.registered', { count: b.enrolled });
  return `${b.enrolled} / ${b.capacity} · ${t('intake.free', { count: b.free ?? 0 })}`;
}

export const STATE_COLOR: Record<BatchState, string> = { open: '#1B7F3B', few: '#B26A00', full: '#B3261E', closed: '#5F6368' };

/** Start in words: "in 3 days" / "tomorrow" / "today". */
export function startsIn(t: TFunction, days: number): string {
  if (days <= 0) return t('intake.starts_today');
  if (days === 1) return t('intake.starts_tomorrow');
  return t('intake.starts_in', { count: days });
}

// ---------------------------------------------------------------------------------------------
// Registration by level and promotion to the next level
// ---------------------------------------------------------------------------------------------
export type RunningCourse = Batch & { weeks_running: number; sessions_done: number; sessions_total: number };
export interface RegisterOptions {
  today: string;
  upcoming: Batch[];
  running: RunningCourse[];
  waiting: number;
}
export async function registerOptions(centreId: string, levelId: string): Promise<RegisterOptions> {
  return unwrap(await supabase.rpc('register_options', { p_centre: centreId, p_level: levelId })) as unknown as RegisterOptions;
}

export interface PromotionCandidate {
  enrolment_id: string;
  student_id: string;
  name: string;
  phone: string | null;
  class_id: string;
  class_name: string;
  level: string;
  passed_on: string;
  next_level_id: string;
  next_level: string;
  waiting: boolean;
  suggested: Batch | null;
}
export async function promotionCandidates(centreId: string): Promise<PromotionCandidate[]> {
  return unwrap(await supabase.rpc('promotion_candidates', { p_centre: centreId })) as unknown as PromotionCandidate[];
}
export type PromoteResult = (RegisterResult | { waitlisted: true; request_id: string; reason: 'no_course' }) & { class_id?: string; class_name?: string; start_date?: string };
export async function promoteToNext(enrolmentId: string, classId?: string | null): Promise<PromoteResult> {
  return unwrap(await supabase.rpc('promote_to_next', { p_enrolment: enrolmentId, p_class: (classId || null) as string })) as unknown as PromoteResult;
}

/** Choice in the "new student" form: a course (rentrée or running) or the waiting list of the level. */
export const WAITLIST = 'waitlist';
export function defaultChoice(o: RegisterOptions | undefined): string {
  if (!o) return '';
  const open = o.upcoming.find((b) => b.state === 'open' || b.state === 'few');
  return open?.id ?? (o.upcoming.length || o.running.length ? '' : WAITLIST);
}
