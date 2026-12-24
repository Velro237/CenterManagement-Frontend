/** Centre exams: planning, results per attempt, retakes. Rights, rule and next steps come from the server (exam_overview). */
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { CentreExamRow, ExamFormat, ExamModule, ModuleMax } from './teacher';

export type RetakeScope = 'failed_modules' | 'whole_exam';
export type ExamNext = 'planned' | 'missed' | 'no_retake_left' | 'retake' | null;

export interface ExamStudent {
  student_id: string;
  full_name: string;
  enrolment_status: string;
  /** modules to sit in this exam: all four, or only the failed ones in a retake */
  modules: ExamModule[];
  attempt: number;
  /** saved points; in a retake also the points carried over from the attempt before */
  scores: Partial<Record<ExamModule, number | null>> | null;
  has_result: boolean;
  passed: boolean | null;
  carried: ExamModule[];
  failed_modules: ExamModule[];
  next: ExamNext;
  next_exam_id: string | null;
}
export interface ExamRule {
  pass_mark: number;
  /** null = average rule, no minimum per module */
  module_min: number | null;
  retake_scope: RetakeScope;
  max_retakes: number;
}
export interface ExamOverview {
  exam: CentreExamRow;
  held: boolean;
  can_grade: boolean;
  can_plan: boolean;
  has_results: boolean;
  rule: ExamRule;
  chain: { id: string; title: string | null; date: string; retake: boolean }[];
  students: ExamStudent[];
}
export interface ExamSlot {
  title?: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  room_id: string | null;
  room: string | null;
}
export type ExamInput = ExamSlot &
  ({ id: string } | { class_id: string; type: CentreExamRow['type']; format: ExamFormat; module_max: ModuleMax });

export async function examOverview(examId: string): Promise<ExamOverview> {
  return unwrap(await supabase.rpc('exam_overview', { p_exam: examId })) as unknown as ExamOverview;
}

export async function saveCentreExam(centreId: string, exam: ExamInput): Promise<{ id: string }> {
  return unwrap(await supabase.rpc('save_centre_exam', { p_centre: centreId, p: exam as never })) as unknown as { id: string };
}

export async function cancelCentreExam(examId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_centre_exam', { p_exam: examId, p_reason: reason });
  if (error) throw error;
}

export async function planExamRetake(examId: string, slot: ExamSlot, students: string[]): Promise<{ id: string; students: number }> {
  return unwrap(await supabase.rpc('plan_exam_retake', { p_exam: examId, p: slot as never, p_students: students })) as unknown as {
    id: string;
    students: number;
  };
}

export type UpcomingExam = Pick<CentreExamRow, 'id' | 'type' | 'title' | 'date' | 'start_time' | 'end_time' | 'room'> & {
  class?: { name: string } | null;
  modules: ExamModule[] | null;
};

/** The student's own planned exams; a retake only when they are on its list, with the modules to sit. */
export async function myUpcomingExams(studentId: string, today: string): Promise<UpcomingExam[]> {
  const rows = unwrap(
    await supabase
      .from('centre_exams')
      .select('id, type, title, date, start_time, end_time, room, retake_of, class:classes(name), candidates:centre_exam_candidates(student_id, modules)')
      .gte('date', today)
      .order('date'),
  ) as unknown as (UpcomingExam & { retake_of: string | null; candidates: { student_id: string; modules: ExamModule[] }[] })[];
  return rows
    .map((e) => ({ ...e, modules: e.candidates.find((c) => c.student_id === studentId)?.modules ?? null }))
    .filter((e) => !e.retake_of || e.modules);
}

/** Students a retake can be planned for: failed with an attempt left, or missed the exam. */
export function retakeCandidates(students: ExamStudent[]): ExamStudent[] {
  return students.filter((s) => s.next === 'retake' || s.next === 'missed');
}

/** Modules a student repeats: everything after a missed exam or with the rule "whole exam", else the failed ones. */
export function retakeModules(s: Pick<ExamStudent, 'next' | 'failed_modules'>, scope: RetakeScope, all: readonly ExamModule[]): ExamModule[] {
  return s.next === 'missed' || scope === 'whole_exam' || !s.failed_modules.length ? [...all] : s.failed_modules;
}
