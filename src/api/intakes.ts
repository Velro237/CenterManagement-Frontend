/** Rentrées: batches per level (planned by the owner / branch manager), registration and waiting list (front desk), student and guardian view. */
import type { TFunction } from 'i18next';

import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { ScheduleSlot } from './types';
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
