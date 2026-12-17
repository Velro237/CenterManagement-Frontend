/** Parents and guardians (P2-4): links, consent, child overview, absence alerts, front-desk tasks. */
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export const RELATIONS = ['mother', 'father', 'guardian', 'other'] as const;
export type Relation = (typeof RELATIONS)[number];
export type LinkStatus = 'active' | 'pending_consent' | 'declined' | 'revoked';
export type ParentsPolicy = 'none' | 'minors' | 'all';

export interface GuardianRow {
  link_id: string;
  guardian_id: string;
  full_name: string;
  phone: string | null;
  relation: Relation;
  status: LinkStatus;
  sees_finance: boolean;
  has_login: boolean;
  created_at: string;
}
export interface StudentGuardians {
  enabled: boolean;
  policy: ParentsPolicy;
  minor: boolean;
  new_link_status: LinkStatus | null;
  guardians: GuardianRow[];
}
export interface ChildRow {
  link_id: string;
  student_id: string;
  full_name: string;
  centre_id: string;
  centre_name: string;
  relation: Relation;
  sees_finance: boolean;
  classes: string[];
  open_alerts: number;
}
export interface AlertRow {
  id: string;
  absences: number;
  window_days: number;
  status: 'open' | 'meeting_requested' | 'closed';
  created_at: string;
  meeting?: { status: 'open' | 'done' | 'cancelled'; result_note: string | null } | null;
}
export interface ChildOverview {
  student: { id: string; full_name: string; student_number: string | null };
  centre: { id: string; name: string; phone: string | null };
  classes: { id: string; name: string; level: string; teacher: string | null; start_date: string; end_date: string }[];
  attendance: {
    window_days: number;
    sessions: number;
    absences: number;
    rate: number | null;
    last_absences: { date: string; class: string; status: 'absent' | 'excused' }[];
  };
  grades: { assessment: string; module: string | null; score: number; max_score: number; date: string; class: string }[];
  assignments: { title: string; due_at: string | null; status: string | null; score: number | null; max_score: number }[];
  exam_results: { level: string; date: string; kind: string; provider: string | null; total: number; max_total: number; passed: boolean | null }[];
  upcoming_exams: { title: string; level: string; date: string; kind: 'centre' | 'official'; status?: string }[];
  certificates: { number: string; level: string; issued_at: string }[];
  finance: { balance: number; overdue_amount: number; next_due: { label: string | null; balance: number; due_date: string } | null } | null;
  alerts: AlertRow[];
}
export interface DeskTask {
  id: string;
  kind: 'meeting_request' | 'follow_up';
  status: 'open' | 'done' | 'cancelled';
  note: string | null;
  result_note: string | null;
  student_id: string;
  student: string;
  student_phone: string | null;
  requested_by: string | null;
  by_parent: boolean;
  alert: { id: string; absences: number; window_days: number } | null;
  guardians: { full_name: string; phone: string | null; relation: Relation }[];
  created_at: string;
  done_at: string | null;
}
export interface CentreAlert {
  id: string;
  student_id: string;
  student: string;
  absences: number;
  threshold: number;
  window_days: number;
  status: AlertRow['status'];
  created_at: string;
  note: string | null;
  guardians: number;
}

/** Parents can be linked only when the module is on and the centre policy is not 'none'. */
export function parentsAvailable(modules: string[] | null | undefined, policy: string | null | undefined): boolean {
  return (modules == null || modules.includes('parents')) && !!policy && policy !== 'none';
}

/** Attendance rate tone: ≥ 85 % good, ≥ 70 % warn, else bad. */
export function attendanceTone(rate: number | null | undefined): 'good' | 'warn' | 'bad' | undefined {
  if (rate == null) return undefined;
  if (rate >= 85) return 'good';
  if (rate >= 70) return 'warn';
  return 'bad';
}

/** Cameroon phone check (9 digits, optional +237) – the server normalises the same way. */
export function validPhone(phone: string): boolean {
  const d = phone.replace(/[^0-9]/g, '');
  return d.length === 9 || (d.length === 12 && d.startsWith('237'));
}

export const STATUS_COLORS: Record<LinkStatus, string> = {
  active: '#0F9D58',
  pending_consent: '#F9A825',
  declined: '#9E9E9E',
  revoked: '#9E9E9E',
};

export async function myChildren(): Promise<ChildRow[]> {
  return unwrap(await supabase.rpc('my_children')) as unknown as ChildRow[];
}
export async function childOverview(centreId: string, studentId: string): Promise<ChildOverview> {
  return unwrap(await supabase.rpc('child_overview', { p_centre: centreId, p_student: studentId })) as unknown as ChildOverview;
}
export async function studentGuardians(centreId: string, studentId: string): Promise<StudentGuardians> {
  return unwrap(await supabase.rpc('student_guardians', { p_centre: centreId, p_student: studentId })) as unknown as StudentGuardians;
}
export async function inviteGuardian(
  centreId: string,
  studentId: string,
  input: { fullName: string; phone: string; relation: Relation; seesFinance: boolean },
): Promise<{ link_id: string; status: LinkStatus }> {
  return unwrap(
    await supabase.rpc('invite_guardian', {
      p_centre: centreId,
      p_student: studentId,
      p_full_name: input.fullName.trim(),
      p_phone: input.phone,
      p_relation: input.relation,
      p_sees_finance: input.seesFinance,
    }),
  ) as unknown as { link_id: string; status: LinkStatus };
}
export async function respondGuardianLink(linkId: string, accept: boolean): Promise<LinkStatus> {
  return unwrap(await supabase.rpc('respond_guardian_link', { p_link: linkId, p_accept: accept })) as LinkStatus;
}
export async function setGuardianFinance(linkId: string, seesFinance: boolean): Promise<void> {
  unwrap(await supabase.rpc('update_guardian_link', { p_link: linkId, p_sees_finance: seesFinance, p_reason: 'finance visibility' }));
}
export async function removeGuardianLink(linkId: string, reason: string): Promise<void> {
  unwrap(await supabase.rpc('remove_guardian_link', { p_link: linkId, p_reason: reason }));
}
export async function requestMeeting(centreId: string, studentId: string, note: string | null, alertId: string | null): Promise<string> {
  return unwrap(
    await supabase.rpc('request_meeting', { p_centre: centreId, p_student: studentId, p_note: note ?? undefined, p_alert: alertId ?? undefined }),
  ) as string;
}
export async function listDeskTasks(centreId: string, status: 'open' | 'done' | null = 'open', limit = 30): Promise<{ total: number; items: DeskTask[] }> {
  return unwrap(
    await supabase.rpc('list_desk_tasks', { p_centre: centreId, p_status: status ?? undefined, p_limit: limit }),
  ) as unknown as { total: number; items: DeskTask[] };
}
export async function completeDeskTask(taskId: string, note: string, cancel = false): Promise<void> {
  unwrap(await supabase.rpc('complete_desk_task', { p_task: taskId, p_result_note: note, p_cancel: cancel }));
}
export async function listAbsenceAlerts(centreId: string, status: 'open' | 'closed' | null = 'open', limit = 30): Promise<CentreAlert[]> {
  return unwrap(
    await supabase.rpc('list_absence_alerts', { p_centre: centreId, p_status: status ?? undefined, p_limit: limit }),
  ) as unknown as CentreAlert[];
}
export async function closeAbsenceAlert(alertId: string, note: string | null): Promise<void> {
  unwrap(await supabase.rpc('close_absence_alert', { p_alert: alertId, p_note: note ?? undefined }));
}
