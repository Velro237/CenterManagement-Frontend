import { supabase } from '@/lib/supabase';
import { isIsoDate } from '@/lib/format';
import { unwrap } from '@/lib/useAsync';

export interface Person {
  id: string;
  name: string;
  phone: string | null;
}

export interface FileCourse {
  enrolment_id: string;
  class_id: string;
  class: string;
  level_key: string | null;
  language: string | null;
  level: string | null;
  status: 'active' | 'completed' | 'passed' | 'failed' | 'dropped' | string;
  enrolled_at: string;
  start_date: string;
  end_date: string;
  room: string | null;
  teacher: Person | null;
  tutors: Person[];
  attendance: { sessions: number; present: number; absent: number; excused: number; rate: number | null };
  sessions_held: number;
  sessions_total: number;
  result: { running_pct: number | null; total_pct: number | null; final_done: boolean; modules: Record<string, number> } | null;
  fees: { total: number; paid: number; open: number; overdue: number; deadline: string | null } | null;
}

export interface FileAttendanceRecord {
  date: string;
  start: string;
  end: string;
  class: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  note: string | null;
  topic: string | null;
}

export interface FileGrade {
  assessment: string;
  module: string | null;
  score: number;
  max_score: number;
  pct: number;
  date: string;
  class: string;
  kind: string | null;
}

export interface FileExamResult {
  id: string;
  level: string;
  date: string;
  kind: 'centre' | 'official';
  provider: string | null;
  total: number;
  max_total: number;
  max_per_module: number;
  lesen: number | null;
  horen: number | null;
  schreiben: number | null;
  sprechen: number | null;
  passed: boolean | null;
}

export interface FileUpcomingExam {
  title: string;
  kind: string;
  date: string;
  time?: string | null;
  room?: string | null;
  class?: string;
  level?: string;
  status?: string;
  source: 'plan' | 'centre' | 'official';
}

export interface FileCertificate {
  id: string;
  number: string;
  level: string;
  status: 'draft' | 'issued' | 'replaced' | 'revoked';
  issued_at: string | null;
  created_at: string;
  class: string | null;
  verification_token: string;
  approved_by: string | null;
  open_fees: number | null;
}

export interface FileGuardian {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  relation: 'mother' | 'father' | 'guardian' | 'other';
  status: 'active' | 'pending_consent';
  sees_finance: boolean;
  since: string;
  has_login: boolean;
}

export interface FileFee {
  fee_id: string;
  label: string | null;
  type: string;
  amount: number;
  paid: number;
  balance: number;
  status: 'paid' | 'partial' | 'unpaid';
  overdue: boolean;
  days_late: number;
  due_date: string;
  enrolment_id: string | null;
  class: string | null;
  instalment_no: number | null;
  original_amount: number | null;
  adjust_reason: string | null;
  deadline: string | null;
  paid_at: string | null;
}

export interface FilePayment {
  id: string;
  batch_id: string | null;
  amount: number;
  method: string;
  reference: string | null;
  provider: string;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  paid_at: string | null;
  recorded_at: string;
  captured_at: string | null;
  note: string | null;
  collected_by: { id: string; name: string; role: string | null } | null;
  online: boolean;
  receipt: { id: string; number: string } | null;
  receipt_payment_id: string;
  allocations: { fee_id: string | null; label: string; amount: number }[];
}

export interface FileHistoryEntry {
  at: string;
  action: string;
  table: string;
  reason: string | null;
  actor: string | null;
  data: Record<string, string | boolean | null>;
}

export interface StudentFile {
  student: {
    id: string;
    full_name: string;
    phone: string | null;
    email: string | null;
    gender: string | null;
    date_of_birth: string | null;
    place_of_birth: string | null;
    avatar_path: string | null;
    has_login: boolean;
    student_number: string | null;
    status: string;
    registered_at: string;
    no_smartphone: boolean;
    first_enrolment: string | null;
    last_login: string | null;
  };
  details: Partial<Record<keyof StudentDetails, string | null>> | null;
  sees_finance: boolean;
  policy: { level_deadline_days: number | null; level_paid_required: boolean; block_after_days: number | null };
  courses: FileCourse[];
  attendance: {
    sessions: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
    absent_30: number;
    rate: number | null;
    records: FileAttendanceRecord[];
  };
  grades: FileGrade[];
  exam_results: FileExamResult[];
  upcoming_exams: FileUpcomingExam[];
  certificates: FileCertificate[];
  guardians: FileGuardian[];
  fees: FileFee[] | null;
  balance: { total_due: number; total_paid: number; balance: number; overdue_amount: number; oldest_overdue_date: string | null; overdue_fees: number } | null;
  payments: FilePayment[] | null;
  block: { id: string; scopes: string[]; reason: string; blocked_at: string; auto: boolean } | null;
  history: FileHistoryEntry[];
}

/** Everything the owner / front desk sees in a student's file (one call). */
export async function getStudentFile(centreId: string, studentId: string): Promise<StudentFile> {
  return unwrap(await supabase.rpc('student_file', { p_centre: centreId, p_student: studentId })) as unknown as StudentFile;
}

/** Average of the grades in percent (null without grades). */
export function averagePct(grades: Pick<FileGrade, 'score' | 'max_score'>[]): number | null {
  const max = grades.reduce((s, g) => s + Number(g.max_score), 0);
  if (!max) return null;
  return Math.round((1000 * grades.reduce((s, g) => s + Number(g.score), 0)) / max) / 10;
}

/** State of a course's payment against its deadline: paid, on track, due soon (≤ 14 days), late. */
export function deadlineState(fees: FileCourse['fees'], today: string): 'paid' | 'ok' | 'soon' | 'late' | 'none' {
  if (!fees || fees.total === 0) return 'none';
  if (fees.open <= 0) return 'paid';
  if (fees.overdue > 0) return 'late';
  if (fees.deadline) {
    if (fees.deadline < today) return 'late';
    const days = Math.round((new Date(fees.deadline).getTime() - new Date(today).getTime()) / 86400000);
    if (days <= 14) return 'soon';
  }
  return 'ok';
}

/** Collections grouped by day, newest first. */
export function paymentsByDay(payments: FilePayment[]): { day: string; items: FilePayment[]; total: number }[] {
  const map = new Map<string, FilePayment[]>();
  for (const p of payments) {
    const day = (p.paid_at ?? p.recorded_at).slice(0, 10);
    map.set(day, [...(map.get(day) ?? []), p]);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([day, items]) => ({ day, items, total: items.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0) }));
}

// ---------------------------------------------------------------------------------------------
// Registration details (optional at enrolment, editable later)
// ---------------------------------------------------------------------------------------------
export const OCCUPATIONS = ['student', 'employed', 'self_employed', 'other'] as const;
export const GOALS = ['study', 'ausbildung', 'work', 'family', 'exam', 'personal', 'other'] as const;
export const CONTACT_RELATIONS = ['mother', 'father', 'guardian', 'spouse', 'sibling', 'other'] as const;
export const CERT_PROVIDERS = ['goethe', 'telc', 'osd', 'ecl', 'testdaf', 'dsh', 'other'] as const;
export const CERT_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

export interface StudentDetails {
  address: string;
  city: string;
  occupation: string;
  school_or_employer: string;
  id_type: string;
  id_number: string;
  goal: string;
  goal_note: string;
  target_level: string;
  target_date: string;
  source: string;
  contact_name: string;
  contact_phone: string;
  contact_relation: string;
  secondary_contact_name: string;
  secondary_contact_phone: string;
  secondary_contact_relation: string;
  notes: string;
}

export const EMPTY_DETAILS: StudentDetails = {
  address: '',
  city: '',
  occupation: '',
  school_or_employer: '',
  id_type: '',
  id_number: '',
  goal: '',
  goal_note: '',
  target_level: '',
  target_date: '',
  source: '',
  contact_name: '',
  contact_phone: '',
  contact_relation: '',
  secondary_contact_name: '',
  secondary_contact_phone: '',
  secondary_contact_relation: '',
  notes: '',
};

export interface PriorCertificate {
  provider: string;
  level: string;
  date: string;
}

/** Details as stored (nulls) → form strings. */
export function detailsToForm(d: Partial<Record<keyof StudentDetails, string | null>> | null | undefined): StudentDetails {
  const out = { ...EMPTY_DETAILS };
  for (const k of Object.keys(EMPTY_DETAILS) as (keyof StudentDetails)[]) out[k] = (d?.[k] ?? '') as string;
  return out;
}

// Omit retired enrolment questions so existing answers stay intact when staff edit details.
const EDITABLE_DETAILS = [
  'address', 'city', 'occupation', 'school_or_employer', 'goal',
  'contact_name', 'contact_phone', 'contact_relation',
  'secondary_contact_name', 'secondary_contact_phone', 'secondary_contact_relation', 'notes',
] as const satisfies readonly (keyof StudentDetails)[];

/** True when nothing optional was filled in (no call needed). */
export function detailsEmpty(d: StudentDetails): boolean {
  return EDITABLE_DETAILS.every((key) => !d[key].trim());
}

/** Form → RPC payload: trimmed, empty = "" (clears), contact phone normalised to +237… */
export function detailsPayload(d: StudentDetails): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of EDITABLE_DETAILS) out[key] = d[key].trim();
  for (const key of ['contact_phone', 'secondary_contact_phone']) {
    if (!out[key]) continue;
    const digits = out[key].replace(/\D/g, '');
    out[key] = digits.length === 9 ? `+237${digits}` : `+${digits}`;
  }
  return out;
}

/** Contact phone: empty, 9 local digits or an international number. */
export function contactPhoneValid(p: string): boolean {
  const digits = p.replace(/\D/g, '');
  if (!digits) return true;
  return p.trim().startsWith('+') ? digits.length >= 8 && digits.length <= 15 : digits.length === 9 || (digits.startsWith('237') && digits.length === 12);
}

export async function saveStudentDetails(centreId: string, studentId: string, d: StudentDetails) {
  return unwrap(await supabase.rpc('save_student_details', { p_centre: centreId, p_student: studentId, p_details: detailsPayload(d) }));
}

export async function addPriorCertificate(centreId: string, studentId: string, c: PriorCertificate) {
  return unwrap(
    await supabase.rpc('add_prior_certificate', { p_centre: centreId, p_student: studentId, p_provider: c.provider, p_level: c.level as never, p_date: c.date }),
  ) as string;
}

/** Validate the contact phone and any prior certificates entered. */
export function detailsValid(d: StudentDetails, certs: PriorCertificate[]): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return (
    contactPhoneValid(d.contact_phone) &&
    contactPhoneValid(d.secondary_contact_phone) &&
    certs.every((c) => c.provider && c.level && isIsoDate(c.date) && c.date <= today)
  );
}

