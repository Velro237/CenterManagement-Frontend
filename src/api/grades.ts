/** Grade sheet per course (four modules per exam) and the centre pass rule set by the owner. */
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { RetakeScope } from './centreExams';
import type { ExamFormat } from './teacher';
import { MODULES, type ModuleKey, type PassCheck } from './teaching';

export interface PassRule {
  pass_mark: number;
  /** null = no minimum per module */
  module_min: number | null;
  source: 'plan' | 'centre';
  can_change?: boolean;
}
export interface SheetExam {
  name: string;
  date: string;
  max_score: number;
  students?: number;
}
export interface SheetStudent {
  student_id: string;
  full_name: string;
  enrolment_id: string;
  status: string;
  scores: Partial<Record<ModuleKey, number>>;
  pass: PassCheck;
}
export interface GradeSheet {
  class: { id: string; name: string; level_id: string };
  can_edit: boolean;
  rule: PassRule;
  exams: SheetExam[];
  exam: SheetExam | null;
  students: SheetStudent[];
  /** centre grading scale: proposed maximum for a new exam */
  default_max?: number;
}
export type SheetValues = Record<string, Partial<Record<ModuleKey, string>>>;

export async function gradeSheet(classId: string, exam?: string | null): Promise<GradeSheet> {
  return unwrap(await supabase.rpc('grade_sheet', { p_class: classId, p_assessment: (exam || null) as string })) as unknown as GradeSheet;
}

export async function saveGradeSheet(
  classId: string,
  exam: { name: string; date: string; max: number; oldName?: string | null },
  rows: SheetRow[],
): Promise<GradeSheet> {
  return unwrap(
    await supabase.rpc('save_grade_sheet', {
      p_class: classId,
      p_assessment: exam.name.trim(),
      p_date: exam.date,
      p_max: exam.max,
      p_rows: rows as never,
      p_old_name: (exam.oldName || null) as string,
    }),
  ) as unknown as GradeSheet;
}

export type SheetRow = { student_id: string } & Partial<Record<ModuleKey, number | null>>;

/** Parses "12,5" / "12.5" → 12.5; '' → null; anything else → NaN. */
export function parseScore(v: string | undefined): number | null {
  const s = (v ?? '').trim().replace(',', '.');
  if (s === '') return null;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

/** Rows to send: only fields the user changed; an emptied field clears the saved score. */
export function changedRows(saved: SheetStudent[], edits: SheetValues): SheetRow[] {
  const out: SheetRow[] = [];
  for (const [sid, e] of Object.entries(edits)) {
    const before = saved.find((s) => s.student_id === sid)?.scores ?? {};
    const row: SheetRow = { student_id: sid };
    let any = false;
    for (const m of MODULES) {
      if (e[m] === undefined) continue;
      const v = parseScore(e[m]);
      if ((v ?? null) === (before[m] != null ? Number(before[m]) : null)) continue;
      row[m] = v;
      any = true;
    }
    if (any) out.push(row);
  }
  return out;
}

/** First invalid value (not a number or outside 0 – max), or null when all are fine. */
export function invalidScore(edits: SheetValues, max: number): string | null {
  for (const e of Object.values(edits))
    for (const m of MODULES) {
      const v = parseScore(e[m]);
      if (v === null) continue;
      if (Number.isNaN(v) || v < 0 || v > max) return e[m] ?? '';
    }
  return null;
}

/** Live pass preview for one student of this exam: percent per module and whether this exam alone meets the rule. */
export function previewExam(scores: Partial<Record<ModuleKey, number | null>>, max: number, rule: Pick<PassRule, 'pass_mark' | 'module_min'>) {
  const pct: Partial<Record<ModuleKey, number>> = {};
  let sum = 0;
  let complete = true;
  for (const m of MODULES) {
    const v = scores[m];
    if (v == null || Number.isNaN(v)) {
      complete = false;
      continue;
    }
    pct[m] = Math.round((1000 * v) / max) / 10;
    sum += v;
  }
  const total = complete ? Math.round((1000 * sum) / (4 * max)) / 10 : null;
  const failing = MODULES.filter((m) => rule.module_min != null && pct[m] != null && (pct[m] as number) < (rule.module_min as number));
  const ok = total != null && total >= rule.pass_mark && failing.length === 0;
  return { pct, total, failing, ok, complete };
}

export interface CentrePassRule {
  pass_mark: number;
  /** 0 = no minimum per module */
  module_min_pct: number;
  /** what a student repeats after a failed exam */
  retake_scope: RetakeScope;
  max_retakes: number;
  /** points per module for new exams (default 60) */
  grade_scale: number;
  exam_format: ExamFormat;
  can_edit: boolean;
  plans_enabled: boolean;
  plans: { level_id: string; level: string; pass_mark: number; module_min_pct: number }[];
}
export async function centrePassRule(centreId: string): Promise<CentrePassRule> {
  return unwrap(await supabase.rpc('centre_pass_rule', { p_centre: centreId })) as unknown as CentrePassRule;
}
/** moduleMin 0 = average rule (no minimum per module) */
export async function setPassRule(
  centreId: string,
  rule: { passMark: number; moduleMin: number; retakeScope: RetakeScope; maxRetakes: number },
  applyToPlans = false,
): Promise<CentrePassRule> {
  return unwrap(
    await supabase.rpc('set_pass_rule', {
      p_centre: centreId,
      p_pass_mark: rule.passMark,
      p_module_min: rule.moduleMin,
      p_apply_to_plans: applyToPlans,
      p_retake_scope: rule.retakeScope,
      p_max_retakes: rule.maxRetakes,
    }),
  ) as unknown as CentrePassRule;
}

export async function setGradingScale(centreId: string, scale: number, format: ExamFormat): Promise<CentrePassRule> {
  return unwrap(await supabase.rpc('set_grading_scale', { p_centre: centreId, p_scale: scale, p_format: format })) as unknown as CentrePassRule;
}

/** Students of the sheet that would end up with one to three scores after the edits (all four or none). */
export function incompleteStudents(saved: SheetStudent[], edits: SheetValues): string[] {
  const out: string[] = [];
  for (const [sid, e] of Object.entries(edits)) {
    const before = saved.find((s) => s.student_id === sid)?.scores ?? {};
    const n = MODULES.filter((m) => {
      const v = e[m] !== undefined ? parseScore(e[m]) : before[m] != null ? Number(before[m]) : null;
      return v !== null;
    }).length;
    if (n > 0 && n < 4) out.push(sid);
  }
  return out;
}
