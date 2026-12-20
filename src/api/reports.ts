/** Reports (P2-8): bulk drafts per course, teacher comment, owner signature, printable PDF (FR/EN). */
import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export type ReportTrigger = 'manual' | 'after_test' | 'after_mid' | 'after_final' | 'monthly';
export interface ReportRow {
  id: string;
  student_id: string;
  student_name: string;
  period_key: string;
  period_label: string;
  trigger: ReportTrigger;
  language: 'fr' | 'en' | 'de';
  status: 'draft' | 'issued';
  teacher_comment: string | null;
  issued_at: string | null;
  signer_name: string | null;
  created_at: string;
}
export interface ClassReports {
  enabled: boolean;
  can_sign?: boolean;
  fields?: string[];
  language?: 'fr' | 'en';
  schedule?: string[];
  reports?: ReportRow[];
}
export interface MyReport {
  id: string;
  class_name: string;
  period_label: string;
  issued_at: string;
  language: 'fr' | 'en' | 'de';
}
export interface ReportPeriod {
  key: string;
  label: string;
  trigger: ReportTrigger;
  reports: ReportRow[];
  drafts: number;
}

/** Reports of a course grouped by period, newest first (one card per period). */
export function groupByPeriod(rows: ReportRow[]): ReportPeriod[] {
  const map = new Map<string, ReportPeriod>();
  for (const r of rows) {
    const p = map.get(r.period_key) ?? {
      key: r.period_key,
      label: r.period_label,
      trigger: r.trigger,
      reports: [],
      drafts: 0,
    };
    p.reports.push(r);
    if (r.status === 'draft') p.drafts++;
    map.set(r.period_key, p);
  }
  return [...map.values()].sort((a, b) => (b.reports[0]?.created_at ?? '').localeCompare(a.reports[0]?.created_at ?? ''));
}
/** The PDF function prints at most 60 reports per call. */
export function chunk<T>(xs: T[], size = 60): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += size) out.push(xs.slice(i, i + size));
  return out;
}

export async function listClassReports(classId: string): Promise<ClassReports> {
  return unwrap(await supabase.rpc('list_class_reports', { p_class: classId })) as unknown as ClassReports;
}
export async function generateClassReports(classId: string, label?: string): Promise<{ created: number; period_key: string }> {
  return unwrap(
    await supabase.rpc('generate_class_reports', {
      p_class: classId,
      p_label: label || undefined,
    }),
  ) as unknown as { created: number; period_key: string };
}
export async function setReportComment(id: string, comment: string): Promise<void> {
  unwrap(
    await supabase.rpc('set_report_comment', {
      p_report: id,
      p_comment: comment,
    }),
  );
}
export async function issueClassReports(classId: string, periodKey: string): Promise<{ issued: number }> {
  return unwrap(
    await supabase.rpc('issue_class_reports', {
      p_class: classId,
      p_period_key: periodKey,
    }),
  ) as unknown as { issued: number };
}
export async function discardReport(id: string): Promise<void> {
  unwrap(await supabase.rpc('discard_report', { p_report: id }));
}
export async function myReports(centreId: string, studentId?: string): Promise<MyReport[]> {
  return unwrap(
    await supabase.rpc('my_reports', {
      p_centre: centreId,
      p_student: studentId ?? undefined,
    }),
  ) as unknown as MyReport[];
}
export async function printReports(ids: string[]): Promise<{ url: string; count: number }> {
  return callFunction<{ url: string; count: number }>('generate-report', {
    report_ids: ids,
  });
}
