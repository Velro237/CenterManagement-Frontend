import { toDate } from '@/lib/format';
import { PAGE_SIZE } from '@/config';
import { studentSearchFilter } from '@/lib/studentSearch';
import { unwrap } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import type { PaymentMethod, PaymentRow, StudentRow } from './types';

export type StudentStatusFilter = 'active' | 'suspended' | 'invited';
export type StudentPayFilter = 'overdue' | 'open' | 'paid';

export interface StudentFilter {
  status: StudentStatusFilter | null;
  classId: string | null;
  levelId: string | null;
  pay: StudentPayFilter | null;
}

export const NO_STUDENT_FILTER: StudentFilter = { status: null, classId: null, levelId: null, pay: null };

const intersect = (a: string[] | null, b: string[]): string[] => (a === null ? b : a.filter((x) => b.includes(x)));

/** Students with an active enrolment in one of the classes. */
async function studentsInClasses(centreId: string, classIds: string[]): Promise<string[]> {
  if (!classIds.length) return [];
  const rows = unwrap(
    await supabase.from('enrolments').select('student_id').eq('centre_id', centreId).in('class_id', classIds).eq('status', 'active').is('deleted_at', null),
  ) as { student_id: string }[];
  return [...new Set(rows.map((r) => r.student_id))];
}

/**
 * Student directory with search and filters (status, class, level, payment state). Class, level and
 * payment filters are resolved to student ids first, so paging and search still run on the server.
 */
export async function listStudentsFiltered(centreId: string, search: string, f: StudentFilter, page = 0): Promise<StudentRow[]> {
  let ids: string[] | null = null;
  if (f.classId) ids = intersect(ids, await studentsInClasses(centreId, [f.classId]));
  if (f.levelId) {
    const classes = unwrap(await supabase.from('classes').select('id').eq('centre_id', centreId).eq('level_id', f.levelId).is('deleted_at', null)) as { id: string }[];
    ids = intersect(ids, await studentsInClasses(centreId, classes.map((c) => c.id)));
  }
  let notIn: string[] = [];
  if (f.pay === 'overdue' || f.pay === 'open') {
    let q = supabase.from('student_balances').select('student_id').eq('centre_id', centreId);
    q = f.pay === 'overdue' ? q.gt('overdue_amount', 0) : q.gt('balance', 0);
    ids = intersect(ids, ((unwrap(await q) as { student_id: string }[]) ?? []).map((r) => r.student_id));
  } else if (f.pay === 'paid') {
    const open = unwrap(await supabase.from('student_balances').select('student_id').eq('centre_id', centreId).gt('balance', 0)) as { student_id: string }[];
    notIn = open.map((r) => r.student_id);
  }
  if (ids !== null && ids.length === 0) return [];

  let q = supabase.from('centre_students').select('*').eq('centre_id', centreId).order('full_name').order('student_id').range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  const filter = studentSearchFilter(search);
  if (filter) q = q.or(filter);
  if (f.status) q = q.eq('status', f.status);
  if (ids !== null) q = q.in('student_id', ids);
  if (notIn.length) q = q.not('student_id', 'in', `(${notIn.join(',')})`);
  return unwrap(await q) as unknown as StudentRow[];
}

export interface PaymentFilter {
  search: string;
  method: PaymentMethod | null;
  from: string | null;
  to: string | null;
}

/** Payments, newest first, by student name / reference, payment method and period (paid_at, inclusive dates). */
export async function listPaymentsFiltered(centreId: string, f: PaymentFilter, page = 0): Promise<PaymentRow[]> {
  const s = f.search.trim().replace(/[%,()]/g, '');
  let q = supabase
    .from('payments')
    .select(
      `id, amount, method, reference, paid_at, provider_status, purpose, fee_id, student_id, student:profiles!payments_student_id_fkey${s ? '!inner' : ''}(full_name), fee:fees(label, type), receipt:receipts(id, number, pdf_path)`,
    )
    .eq('centre_id', centreId);
  if (f.method) q = q.eq('method', f.method);
  if (f.from) q = q.gte('paid_at', new Date(`${f.from}T00:00:00`).toISOString());
  if (f.to) q = q.lt('paid_at', new Date(toDate(f.to).setHours(24, 0, 0, 0)).toISOString());
  if (s) q = q.ilike('student.full_name', `%${s}%`);
  return unwrap(await q.order('paid_at', { ascending: false }).order('id').range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)) as unknown as PaymentRow[];
}
