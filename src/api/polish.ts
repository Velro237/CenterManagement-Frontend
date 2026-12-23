import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import { uiLanguage } from '@/i18n';

// ---- audit -----------------------------------------------------------------------------------
export interface AuditRow {
  id: number;
  at: string;
  action: string;
  table_name: string | null;
  record_id: string | null;
  reason: string | null;
  ip: string | null;
  actor_profile_id: string | null;
  actor_name: string | null;
  changed_fields: string[] | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}
export interface AuditFilter {
  actor?: string | null;
  action?: string | null;
  table?: string | null;
  from?: string | null;
  to?: string | null;
}
export const AUDIT_ACTIONS = ['create', 'update', 'soft_delete', 'restore', 'delete', 'login', 'export', 'view_document', 'approve', 'issue', 'reissue', 'revoke', 'verify', 'support_access'];
export const AUDIT_TABLES = ['payments', 'fees', 'enrolments', 'memberships', 'profiles', 'attendance', 'grades', 'submissions', 'certificates', 'levels', 'classes', 'documents', 'payroll_entries', 'teacher_rates'];

export async function getAuditPage(centreId: string, f: AuditFilter, offset = 0, limit = 30): Promise<{ total: number; rows: AuditRow[] }> {
  return unwrap(
    await supabase.rpc('audit_log_page', {
      p_centre: centreId,
      p_actor: f.actor ?? undefined,
      p_action: f.action ?? undefined,
      p_table: f.table ?? undefined,
      p_from: f.from ?? undefined,
      p_to: f.to ?? undefined,
      p_limit: limit,
      p_offset: offset,
    }),
  ) as never;
}

// ---- trends ----------------------------------------------------------------------------------
export interface MonthStat {
  month: string;
  new_students: number;
  income: number;
  attendance_rate: number | null;
  pass_rate: number | null;
  mock_avg: number | null;
}
export interface TeacherStat {
  teacher_id: string;
  name: string;
  classes: number;
  hours: number | null;
  attendance_rate: number | null;
  grade_avg: number | null;
  pass_rate: number | null;
}
export async function getTrends(centreId: string, months = 6): Promise<{ months: MonthStat[]; teachers: TeacherStat[] }> {
  return unwrap(await supabase.rpc('centre_trends', { p_centre: centreId, p_months: months })) as never;
}

// ---- payroll ---------------------------------------------------------------------------------
export interface PayrollLine {
  teacher_id: string;
  name: string;
  sessions: number;
  hours: number;
  rate: number | null;
  gross: number;
  missing_rate: boolean | null;
  practice_sessions?: number;
  practice_hours?: number;
  practice_rate?: number | null;
  /** monthly = fixed salary (prorated), hourly = lessons × rate */
  pay_type?: 'monthly' | 'hourly';
  salary?: number;
}
export interface PayrollEntry {
  id: string;
  teacher_id: string;
  period_start: string;
  period_end: string;
  hours: number;
  rate: number;
  gross: number;
  deductions: { label: string; amount: number }[];
  net: number;
  status: 'draft' | 'final';
  pay_type?: 'monthly' | 'hourly';
  salary?: number;
  teacher?: { full_name: string; phone?: string | null } | null;
  paid_at?: string | null;
  paid_method?: 'momo' | 'orange' | 'cash' | 'bank' | 'other' | null;
  paid_reference?: string | null;
  payout_id?: string | null;
}
export async function getPayrollPreview(centreId: string, from: string, to: string): Promise<PayrollLine[]> {
  return unwrap(await supabase.rpc('payroll_preview', { p_centre: centreId, p_from: from, p_to: to })) as never;
}
export async function createPayroll(centreId: string, from: string, to: string, deductions: Record<string, { label: string; amount: number }[]>) {
  return unwrap(await supabase.rpc('create_payroll', { p_centre: centreId, p_from: from, p_to: to, p_deductions: deductions as never })) as unknown as { id: string; net: number }[];
}
export async function finalizePayroll(centreId: string, from: string, to: string): Promise<number> {
  return unwrap(await supabase.rpc('finalize_payroll', { p_centre: centreId, p_from: from, p_to: to })) as number;
}
export async function reopenPayroll(centreId: string, from: string, to: string, reason: string): Promise<number> {
  return unwrap(await supabase.rpc('reopen_payroll', { p_centre: centreId, p_from: from, p_to: to, p_reason: reason })) as number;
}
export async function listPayrollEntries(centreId: string, from?: string, to?: string): Promise<PayrollEntry[]> {
  let q = supabase.from('payroll_entries').select('*, teacher:profiles(full_name, phone)').eq('centre_id', centreId).is('deleted_at', null).order('period_end', { ascending: false });
  if (from) q = q.eq('period_start', from);
  if (to) q = q.eq('period_end', to);
  return unwrap(await q) as unknown as PayrollEntry[];
}
export async function setTeacherRate(centreId: string, teacherId: string, rate: number, validFrom: string, kind: 'lesson' | 'practice' = 'lesson') {
  unwrap(await supabase.from('teacher_rates').insert({ centre_id: centreId, teacher_id: teacherId, rate_per_hour: rate, valid_from: validFrom, kind }).select('id'));
}
export function payslipPdf(entryId: string) {
  return callFunction<{ url: string }>('generate-payslip', { entry_id: entryId, lang: uiLanguage() });
}
export const EXPORT_DATASETS = ['students', 'staff', 'classes', 'enrolments', 'fees', 'payments', 'attendance', 'grades'] as const;
export function exportCentre(centreId: string, format: 'json' | 'csv' | 'xlsx', dataset?: string) {
  return callFunction<{ url: string; counts: Record<string, number> }>('export-centre', { centre_id: centreId, format, dataset });
}

// ---- gamification ------------------------------------------------------------------------------
export interface Gamification {
  points_total: number;
  points_week: number;
  streak: number;
  longest_streak: number;
  active_today: boolean;
  challenge: { date: string; exercise: boolean; game: boolean; reviews: number; reviews_target: number; completed: boolean };
  badges: { key: string; earned: boolean }[];
}
export async function getGamification(): Promise<Gamification> {
  return unwrap(await supabase.rpc('my_gamification')) as never;
}
export interface LeaderRow {
  me: boolean;
  name: string;
  points: number;
  streak: number;
}
export async function getLeaderboard(classId: string, period: 'week' | 'month'): Promise<LeaderRow[]> {
  return unwrap(await supabase.rpc('class_leaderboard', { p_class: classId, p_period: period })) as never;
}

// ---- system health -------------------------------------------------------------------------------
export interface SystemHealth {
  sources: { id: string; name: string; active: boolean; last_status: string; last_fetched_at: string | null; last_error: string | null }[];
  pending_exam_changes: number;
  payments_failed_7d: number;
  payments_pending: number;
  ai_cost_today_usd: number;
  ai_cost_30d_usd: number;
  ai_by_centre: { centre: string | null; feature: string; calls: number; cost: number }[];
  events: { id: number; kind: string; severity: string; payload: Record<string, unknown>; created_at: string }[];
  cron: { jobname: string; schedule: string; last_run: string | null; last_status: string | null }[];
}
export async function getSystemHealth(): Promise<SystemHealth> {
  return unwrap(await supabase.rpc('system_health')) as never;
}
export async function resolveEvent(id: number) {
  unwrap(await supabase.rpc('resolve_system_event', { p_id: id }));
}
