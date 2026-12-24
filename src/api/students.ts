import { PAGE_SIZE } from '@/config';
import { studentSearchFilter } from '@/lib/studentSearch';
import { unwrap } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import type { StudentRow } from './types';

export async function listStudents(centreId: string, search: string, page = 0): Promise<StudentRow[]> {
  let q = supabase.from('centre_students').select('*').eq('centre_id', centreId).order('full_name').order('student_id').range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  const filter = studentSearchFilter(search);
  if (filter) q = q.or(filter);
  return unwrap(await q) as unknown as StudentRow[];
}

/** Open and overdue amounts for the students shown in the list (RLS: only staff with finance access get rows). */
export async function listStudentBalances(centreId: string, ids: string[]): Promise<Record<string, { balance: number; overdue_amount: number }>> {
  if (!ids.length) return {};
  const { data } = await supabase.from('student_balances').select('student_id, balance, overdue_amount').eq('centre_id', centreId).in('student_id', ids);
  return Object.fromEntries((data ?? []).map((r) => [r.student_id as string, { balance: Number(r.balance ?? 0), overdue_amount: Number(r.overdue_amount ?? 0) }]));
}

export interface StudentIdentity {
  profile: {
    id: string;
    full_name: string;
    phone: string | null;
    email: string | null;
    date_of_birth: string | null;
    place_of_birth: string | null;
    user_id: string | null;
    avatar_path: string | null;
  };
  membership: { student_number: string | null; created_at: string } | null;
}

export async function getStudentIdentity(centreId: string, studentId: string): Promise<StudentIdentity> {
  const [profile, membership] = await Promise.all([
    supabase.from('profiles').select('id, full_name, phone, email, date_of_birth, place_of_birth, user_id, avatar_path').eq('id', studentId).single(),
    supabase.from('memberships').select('student_number, created_at').eq('profile_id', studentId).eq('centre_id', centreId)
      .eq('role', 'student').is('deleted_at', null).maybeSingle(),
  ]);
  return { profile: unwrap(profile), membership: membership.error ? null : membership.data };
}

export async function getStudentEnrolments(centreId: string, studentId: string) {
  return unwrap(await supabase.from('enrolments')
    .select('id, status, enrolled_at, class:classes(id, name, start_date, end_date, level:levels(code, language, level_key))')
    .eq('student_id', studentId).eq('centre_id', centreId).is('deleted_at', null).order('enrolled_at', { ascending: false }));
}

export interface NewStudent {
  full_name: string;
  phone?: string;
  email?: string;
  date_of_birth?: string;
  place_of_birth?: string;
  gender?: string;
  class_id?: string;
}

export async function createStudent(centreId: string, s: NewStudent): Promise<string> {
  return unwrap(
    await supabase.rpc('create_student', {
      p_centre: centreId,
      p_full_name: s.full_name,
      p_phone: s.phone || undefined,
      p_email: s.email || undefined,
      p_date_of_birth: s.date_of_birth || undefined,
      p_place_of_birth: s.place_of_birth || undefined,
      p_gender: s.gender || undefined,
      p_class_id: s.class_id || undefined,
      p_create_fees: true,
    }),
  ) as string;
}

export async function withdrawEnrolment(enrolmentId: string, reason: string, cancelOpenFees: boolean) {
  return unwrap(
    await supabase.rpc('withdraw_enrolment', { p_enrolment: enrolmentId, p_reason: reason, p_cancel_open_fees: cancelOpenFees }),
  ) as unknown as { status: string; cancelled: number; open: number };
}

export async function addFee(centreId: string, studentId: string, type: string, amount: number, label: string, dueDate: string) {
  return unwrap(
    await supabase.rpc('add_fee', { p_centre: centreId, p_student: studentId, p_type: type as never, p_amount: amount, p_label: label, p_due_date: dueDate }),
  );
}
