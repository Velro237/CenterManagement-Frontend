/** Assessment plan per level (P2-7): templates, class calendar, scores, results, promotion, retake / repeat. */
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export type AssessmentKind = 'mini_test' | 'mid' | 'final' | 'mock' | 'retake';
export type TemplateKey = 'none' | 'final_only' | 'mid_final' | 'weekly_mid_final' | 'exam_prep' | 'custom';
export type RetakeRule = 'retake' | 'repeat' | 'retake_or_repeat';
export const MODULES = ['lesen', 'horen', 'schreiben', 'sprechen'] as const;
export const TEMPLATE_KEYS: Exclude<TemplateKey, 'custom'>[] = ['none', 'final_only', 'mid_final', 'weekly_mid_final', 'exam_prep'];

export interface PlanItem {
  kind: Exclude<AssessmentKind, 'retake'>;
  label: string;
  trigger: 'every' | 'after';
  every_n?: number;
  after_lesson?: number;
  weekday?: number | null;
  weight: number;
  modules: string[];
  max_score: number;
  mode: 'paper' | 'in_app';
}
export interface ScheduleEntry {
  kind: AssessmentKind;
  label: string;
  seq: number;
  lesson_no: number;
  date: string | null;
  weight: number;
}
export interface LevelPlan {
  enabled: boolean;
  level_id?: string;
  level?: string;
  lessons?: number;
  default_template?: TemplateKey;
  default_pass_mark?: number | null;
  plan?: {
    id: string;
    template: TemplateKey;
    lessons: number | null;
    pass_mark: number;
    retake_rule: RetakeRule;
    max_retakes: number;
    module_min_pct: number | null;
    items: PlanItem[];
    version: number;
    updated_at: string;
  } | null;
  schedule?: ScheduleEntry[];
}
export interface PlanInput {
  template: TemplateKey;
  lessons?: number | null;
  pass_mark?: number;
  retake_rule?: RetakeRule;
  /** minimum in each of the four modules; null = no module minimum; left out = the template's default (60) */
  module_min_pct?: number | null;
  items?: PlanItem[];
  reason?: string;
}
export interface PlanPreview {
  preview: true;
  template: TemplateKey;
  lessons: number;
  pass_mark: number;
  items: PlanItem[];
  schedule: ScheduleEntry[];
  replaceable: number;
  kept: number;
}
export interface ClassAssessment {
  id: string;
  kind: AssessmentKind;
  label: string;
  seq: number;
  lesson_no: number | null;
  date: string | null;
  weight: number;
  modules: string[];
  max_score: number;
  mode: 'paper' | 'in_app';
  status: 'scheduled' | 'graded';
  moved: boolean;
  move_reason: string | null;
  assignment_id: string | null;
  for_student: string | null;
  for_student_name: string | null;
  scored: number;
}
export interface ClassAssessments {
  enabled: boolean;
  can_grade?: boolean;
  plan?: {
    id: string;
    template: TemplateKey;
    pass_mark: number;
    version: number;
    retake_rule: RetakeRule;
    module_min_pct: number | null;
  } | null;
  lessons?: number;
  outdated?: boolean;
  items?: ClassAssessment[];
}
export interface AssessmentSheet {
  assessment: {
    id: string;
    class_id: string;
    class_name: string;
    kind: AssessmentKind;
    label: string;
    date: string | null;
    modules: string[];
    max_score: number;
    max_per_module: number;
    status: 'scheduled' | 'graded';
    mode: 'paper' | 'in_app';
    assignment_id: string | null;
  };
  can_grade: boolean;
  assignments: { id: string; title: string; due_at: string | null }[];
  students: {
    student_id: string;
    full_name: string;
    scores: Record<string, number>;
  }[];
}
export interface ResultRow {
  enrolment_id: string;
  student_id: string;
  full_name: string;
  enrolment_status: string;
  running_pct: number | null;
  mid_pct: number | null;
  final_pct: number | null;
  total_pct: number | null;
  modules: Record<string, number>;
  at_risk: boolean;
  result: 'passed' | 'failed' | null;
  decision: 'pending' | 'promoted' | 'retake' | 'repeated';
  retakes: number;
}
export interface ClassResults {
  enabled: boolean;
  pass_mark?: number;
  retake_rule?: RetakeRule | null;
  max_retakes?: number | null;
  /** retake or repeat (right "grades") */
  can_decide?: boolean;
  /** enrol in the next level (right "students") */
  can_promote?: boolean;
  students?: ResultRow[];
}
export interface MyAssessments {
  class_id: string;
  class_name: string;
  pass_mark: number;
  running_pct: number | null;
  total_pct: number | null;
  at_risk: boolean;
  result: 'passed' | 'failed' | null;
  items: {
    id: string;
    kind: AssessmentKind;
    label: string;
    date: string | null;
    weight: number;
    status: string;
    pct: number | null;
  }[];
}

/** Sum of the weights (a plan with items must reach 100). */
export function weightSum(items: Pick<PlanItem, 'weight'>[]): number {
  return Math.round(items.reduce((s, i) => s + (Number(i.weight) || 0), 0) * 100) / 100;
}
/** Plan is valid when it has no items or the weights add up to 100 and there is at most one final. */
export function planValid(items: PlanItem[]): boolean {
  if (items.length === 0) return true;
  return weightSum(items) === 100 && items.filter((i) => i.kind === 'final').length <= 1;
}
/** What the desk can still do with a result row. */
export function nextActions(
  r: Pick<ResultRow, 'result' | 'decision' | 'retakes'>,
  rule: RetakeRule | null | undefined,
  maxRetakes: number | null | undefined,
): ('promote' | 'retake' | 'repeat')[] {
  if (r.decision !== 'pending' || !r.result) return [];
  if (r.result === 'passed') return ['promote'];
  const out: ('retake' | 'repeat')[] = [];
  if (rule !== 'repeat' && r.retakes < (maxRetakes ?? 0)) out.push('retake');
  if (rule !== 'retake') out.push('repeat');
  return out;
}
/** Rows for save_assessment_scores from the form state (empty fields are skipped). */
export function scoreRows(modules: string[], values: Record<string, Record<string, string>>): { student_id: string; module?: string; score: number }[] {
  const out: { student_id: string; module?: string; score: number }[] = [];
  for (const [student_id, v] of Object.entries(values)) {
    const keys = modules.length ? modules : ['total'];
    for (const k of keys) {
      const raw = (v[k] ?? '').trim().replace(',', '.');
      if (raw === '' || Number.isNaN(Number(raw))) continue;
      out.push(modules.length ? { student_id, module: k, score: Number(raw) } : { student_id, score: Number(raw) });
    }
  }
  return out;
}

export async function levelAssessmentPlan(levelId: string): Promise<LevelPlan> {
  return unwrap(await supabase.rpc('level_assessment_plan', { p_level: levelId })) as unknown as LevelPlan;
}
export async function previewAssessmentPlan(levelId: string, plan: PlanInput): Promise<PlanPreview> {
  return unwrap(
    await supabase.rpc('save_assessment_plan', {
      p_level: levelId,
      p_plan: plan as never,
      p_preview: true,
    }),
  ) as unknown as PlanPreview;
}
export async function saveAssessmentPlan(levelId: string, plan: PlanInput): Promise<{ id: string; replaceable: number; kept: number }> {
  return unwrap(
    await supabase.rpc('save_assessment_plan', {
      p_level: levelId,
      p_plan: plan as never,
    }),
  ) as unknown as { id: string; replaceable: number; kept: number };
}
export async function generateClassAssessments(classId: string): Promise<{ created: number; replaced: number; kept: number }> {
  return unwrap(await supabase.rpc('generate_class_assessments', { p_class: classId })) as unknown as { created: number; replaced: number; kept: number };
}
export async function classAssessments(classId: string): Promise<ClassAssessments> {
  return unwrap(await supabase.rpc('class_assessments_list', { p_class: classId })) as unknown as ClassAssessments;
}
export async function moveClassAssessment(id: string, date: string, reason: string): Promise<void> {
  unwrap(
    await supabase.rpc('move_class_assessment', {
      p_id: id,
      p_date: date,
      p_reason: reason,
    }),
  );
}
export async function assessmentSheet(id: string): Promise<AssessmentSheet> {
  return unwrap(await supabase.rpc('assessment_sheet', { p_id: id })) as unknown as AssessmentSheet;
}
export async function saveAssessmentScores(
  id: string,
  rows: { student_id: string; module?: string; score: number }[],
): Promise<{ saved: number; students: number }> {
  return unwrap(
    await supabase.rpc('save_assessment_scores', {
      p_id: id,
      p_rows: rows as never,
    }),
  ) as unknown as { saved: number; students: number };
}
export async function importAssessmentScores(id: string, assignmentId: string): Promise<{ saved: number; students: number }> {
  return unwrap(
    await supabase.rpc('import_assessment_scores', {
      p_id: id,
      p_assignment: assignmentId,
    }),
  ) as unknown as { saved: number; students: number };
}
export async function classResults(classId: string): Promise<ClassResults> {
  return unwrap(await supabase.rpc('class_results', { p_class: classId })) as unknown as ClassResults;
}
export async function confirmPromotion(
  enrolmentId: string,
  nextClassId: string | null,
): Promise<{
  certificate_id: string | null;
  next_enrolment_id: string | null;
  first_instalment: { label: string; amount: number; due_date: string } | null;
}> {
  return unwrap(
    await supabase.rpc('confirm_promotion', {
      p_enrolment: enrolmentId,
      p_next_class: nextClassId ?? undefined,
    }),
  ) as never;
}
export async function decideAfterFail(
  enrolmentId: string,
  choice: 'retake' | 'repeat',
  date?: string | null,
  classId?: string | null,
): Promise<{ decision: string }> {
  return unwrap(
    await supabase.rpc('decide_after_fail', {
      p_enrolment: enrolmentId,
      p_choice: choice,
      p_date: date ?? undefined,
      p_class: classId ?? undefined,
    }),
  ) as never;
}
export async function myAssessments(centreId: string): Promise<MyAssessments[]> {
  return unwrap(await supabase.rpc('my_assessments', { p_centre: centreId })) as unknown as MyAssessments[];
}
