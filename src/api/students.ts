import { PAGE_SIZE } from '@/config';
import { unwrap } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import type { DocumentRow, FeeBalance, PaymentRow, StudentBalance, StudentRow } from './types';

export async function listStudents(centreId: string, search: string, page = 0): Promise<StudentRow[]> {
  let q = supabase.from('centre_students').select('*').eq('centre_id', centreId).order('full_name').range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  const s = search.trim();
  if (s) q = q.or(`full_name.ilike.%${s.replace(/[%,()]/g, '')}%,phone.ilike.%${s.replace(/[^0-9+]/g, '') || '#'}%,student_number.ilike.%${s.replace(/[%,()]/g, '')}%`);
  return unwrap(await q) as unknown as StudentRow[];
}

/** Open and overdue amounts for the students shown in the list (RLS: only staff with finance access get rows). */
export async function listStudentBalances(centreId: string, ids: string[]): Promise<Record<string, { balance: number; overdue_amount: number }>> {
  if (!ids.length) return {};
  const { data } = await supabase.from('student_balances').select('student_id, balance, overdue_amount').eq('centre_id', centreId).in('student_id', ids);
  return Object.fromEntries((data ?? []).map((r) => [r.student_id as string, { balance: Number(r.balance ?? 0), overdue_amount: Number(r.overdue_amount ?? 0) }]));
}

export interface StudentDetail {
  profile: { id: string; full_name: string; phone: string | null; email: string | null; date_of_birth: string | null; place_of_birth: string | null; gender: string | null; user_id: string | null; avatar_path?: string | null };
  membership: { student_number: string | null } | null;
  enrolments: { id: string; status: string; enrolled_at: string; class: { id: string; name: string; level: { code: string } | null } | null }[];
  fees: FeeBalance[];
  balance: StudentBalance | null;
  payments: PaymentRow[];
  documents: DocumentRow[];
}

export async function getStudent(centreId: string, studentId: string): Promise<StudentDetail> {
  const [profile, membership, enrolments, fees, balance, payments, documents] = await Promise.all([
    supabase.from('profiles').select('id, full_name, phone, email, date_of_birth, place_of_birth, gender, user_id, avatar_path').eq('id', studentId).single(),
    supabase.from('memberships').select('student_number').eq('profile_id', studentId).eq('centre_id', centreId).eq('role', 'student').maybeSingle(),
    supabase.from('enrolments').select('id, status, enrolled_at, class:classes(id, name, level:levels(code, language, level_key))').eq('student_id', studentId).eq('centre_id', centreId).order('enrolled_at', { ascending: false }),
    supabase.from('fee_balances').select('*').eq('student_id', studentId).eq('centre_id', centreId).order('due_date'),
    supabase.from('student_balances').select('*').eq('student_id', studentId).eq('centre_id', centreId).maybeSingle(),
    supabase
      .from('payments')
      .select('id, amount, method, reference, paid_at, provider_status, purpose, fee_id, student_id, fee:fees(label, type), receipt:receipts(id, number, pdf_path)')
      .eq('student_id', studentId)
      .eq('centre_id', centreId)
      .order('paid_at', { ascending: false }),
    supabase.from('documents').select('id, title, type, storage_path, mime_type, visibility, created_at').eq('owner_profile_id', studentId).eq('centre_id', centreId).order('created_at', { ascending: false }),
  ]);
  return {
    profile: unwrap(profile) as StudentDetail['profile'],
    membership: unwrap(membership) as StudentDetail['membership'],
    enrolments: unwrap(enrolments) as unknown as StudentDetail['enrolments'],
    fees: unwrap(fees) as unknown as FeeBalance[],
    balance: unwrap(balance) as unknown as StudentBalance | null,
    payments: unwrap(payments) as unknown as PaymentRow[],
    documents: unwrap(documents) as unknown as DocumentRow[],
  };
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

export async function enrolStudent(studentId: string, classId: string): Promise<string> {
  return unwrap(await supabase.rpc('enrol_student', { p_student: studentId, p_class: classId, p_create_fees: true })) as string;
}

export async function addFee(centreId: string, studentId: string, type: string, amount: number, label: string, dueDate: string) {
  return unwrap(
    await supabase.rpc('add_fee', { p_centre: centreId, p_student: studentId, p_type: type as never, p_amount: amount, p_label: label, p_due_date: dueDate }),
  );
}
