/** Round 4 (part-time teacher): pass rule, learner view, substitutes, end-of-course reports, login invitations. */
import { supabase } from '@/lib/supabase';
import { callFunction } from '@/lib/functions';
import { unwrap } from '@/lib/useAsync';
import type { Conflict } from './scheduling';
import { uiLanguage } from '@/i18n';

export const MODULES = ['lesen', 'horen', 'schreiben', 'sprechen'] as const;
export type ModuleKey = (typeof MODULES)[number];

export interface PassCheck {
  ok: boolean;
  by_outcome?: boolean;
  total_pct: number | null;
  pass_mark: number;
  module_min: number | null;
  modules: Partial<Record<ModuleKey, number>>;
  failing: ModuleKey[];
  missing: ModuleKey[];
  no_grades: boolean;
}
export interface PassRow extends PassCheck {
  enrolment_id: string;
  student_id: string;
  status: string;
}
export type ResultOutcome =
  | { blocked: true; check: PassCheck; can_override: boolean }
  | { blocked?: false; enrolment_id: string; status: string; certificate_id: string | null; exception?: boolean };

export async function classPassOverview(classId: string): Promise<PassRow[]> {
  return unwrap(await supabase.rpc('class_pass_overview', { p_class: classId })) as unknown as PassRow[];
}

/** "passed" is only saved when the pass rule holds; otherwise {blocked} comes back (the owner may pass with a reason). */
export async function setResult(enrolmentId: string, status: 'active' | 'completed' | 'passed' | 'failed', reason?: string): Promise<ResultOutcome> {
  return unwrap(
    await supabase.rpc('set_enrolment_result', { p_enrolment: enrolmentId, p_status: status, p_reason: (reason || null) as string }),
  ) as unknown as ResultOutcome;
}

/** Short pass line for a list row: "Ø 78 % · L 80 · H 65 · S 55 · Sp 70" */
export function passSummary(p: Pick<PassCheck, 'total_pct' | 'modules'>, short: Record<ModuleKey, string>): string {
  const parts: string[] = [];
  if (p.total_pct != null) parts.push(`Ø ${Math.round(p.total_pct)} %`);
  for (const m of MODULES) if (p.modules?.[m] != null) parts.push(`${short[m]} ${Math.round(p.modules[m] as number)}`);
  return parts.join(' · ');
}

export interface LearnerStats {
  student: { id: string; full_name: string; phone: string | null };
  class: { id: string; name: string; start_date: string | null; end_date: string | null };
  enrolment: { id: string; status: string; since: string };
  can_open_profile: boolean;
  pass: PassCheck;
  attendance: { present: number; late: number; absent: number; excused: number; total: number; pct: number | null };
  homework: { due: number; done: number; late: number; missing: number; avg_pct: number | null };
  grades: { assessment: string; module: string | null; score: number; max_score: number; pct: number | null; date: string }[];
  reports: { id: string; period_label: string; status: string; teacher_comment: string | null }[];
}
export async function learnerStats(classId: string, studentId: string): Promise<LearnerStats> {
  return unwrap(await supabase.rpc('learner_stats', { p_class: classId, p_student: studentId })) as unknown as LearnerStats;
}

export interface SubstituteResult {
  sessions: number;
  conflicts: Conflict[];
  saved?: boolean;
  can_override?: boolean;
}
export async function setSubstitute(
  classId: string,
  teacherId: string | null,
  opts: { weekdays?: number[] | null; from?: string | null; to?: string | null; reason?: string | null } = {},
): Promise<SubstituteResult> {
  return unwrap(
    await supabase.rpc('set_substitute', {
      p_class: classId,
      p_teacher: teacherId as string,
      p_weekdays: (opts.weekdays?.length ? opts.weekdays : null) as number[],
      p_from: (opts.from || null) as string,
      p_to: (opts.to || null) as string,
      p_reason: (opts.reason || null) as string,
    }),
  ) as unknown as SubstituteResult;
}

export interface ReportsToComment {
  class_id: string;
  class_name: string;
  drafts: number;
  without_comment: number;
}
export async function reportsToComment(centreId: string): Promise<ReportsToComment[]> {
  return unwrap(await supabase.rpc('reports_to_comment', { p_centre: centreId })) as unknown as ReportsToComment[];
}

/** Sends the login e-mail (invitation or password link) to a staff member added with an e-mail address. */
export async function sendLoginLink(membershipId: string): Promise<{ sent: 'invite' | 'reset'; email: string }> {
  return callFunction('staff-invite', { membership_id: membershipId, lang: uiLanguage() });
}

/** Reads the tokens of an invitation / reset link (#access_token=…&refresh_token=…&type=invite). */
export function parseAuthHash(hash: string): { access_token: string; refresh_token: string; type: string | null } | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const access_token = p.get('access_token');
  const refresh_token = p.get('refresh_token');
  if (!access_token || !refresh_token) return null;
  return { access_token, refresh_token, type: p.get('type') };
}
