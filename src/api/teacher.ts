import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface TeacherOverview {
  classes: { id: string; name: string; level: string | null; level_label?: string; level_key?: string; language?: string; room: string | null; students: number; schedule: import('./types').ScheduleSlot[] }[];
  today: { id: string; class_id: string; class_name: string; start_time: string; end_time: string; status: string; topic: string | null; marked: number; substitute?: boolean }[];
  upcoming: { id: string; class_id: string; class_name: string; date: string; start_time: string; end_time: string; substitute?: boolean }[];
  to_grade: number;
  unmarked_sessions: number;
}

export async function getTeacherOverview(): Promise<TeacherOverview> {
  return unwrap(await supabase.rpc('teacher_overview')) as unknown as TeacherOverview;
}

export interface SessionRow {
  id: string;
  class_id: string;
  date: string;
  start_time: string;
  end_time: string;
  topic: string | null;
  status: string;
  kind?: 'lesson' | 'practice';
  attendance?: { count: number }[];
  substitute?: { full_name: string } | null;
}

export async function listSessions(classId: string): Promise<SessionRow[]> {
  return unwrap(
    await supabase.from('sessions').select('id, class_id, date, start_time, end_time, topic, status, kind, attendance(count), substitute:profiles!sessions_substitute_id_fkey(full_name)').eq('class_id', classId).order('date', { ascending: false }).order('start_time').limit(60),
  ) as unknown as SessionRow[];
}

export interface RosterEntry {
  student_id: string;
  full_name: string;
  status: AttendanceStatus | null;
  note: string | null;
}

export async function getSessionRoster(sessionId: string) {
  const session = unwrap(
    await supabase.from('sessions').select('id, class_id, date, start_time, end_time, topic, status, class:classes(name, level:levels(code, language, level_key))').eq('id', sessionId).single(),
  ) as unknown as SessionRow & { class: { name: string; level: { code: string } | null } | null };
  const [enr, att] = await Promise.all([
    supabase.from('enrolments').select('student:profiles(id, full_name)').eq('class_id', session.class_id).neq('status', 'dropped'),
    supabase.from('attendance').select('student_id, status, note').eq('session_id', sessionId),
  ]);
  const byStudent = new Map((unwrap(att) as { student_id: string; status: AttendanceStatus; note: string | null }[]).map((a) => [a.student_id, a]));
  const roster: RosterEntry[] = (unwrap(enr) as unknown as { student: { id: string; full_name: string } }[])
    .map((e) => ({ student_id: e.student.id, full_name: e.student.full_name, status: byStudent.get(e.student.id)?.status ?? null, note: byStudent.get(e.student.id)?.note ?? null }))
    .sort((a, b) => a.full_name.localeCompare(b.full_name));
  return { session, roster };
}

export async function saveAttendance(sessionId: string, rows: { student_id: string; status: AttendanceStatus; note?: string | null }[]): Promise<number> {
  return unwrap(await supabase.rpc('save_attendance', { p_session: sessionId, p_rows: rows as never })) as number;
}

export async function generateSessions(classId: string): Promise<number> {
  return unwrap(await supabase.rpc('generate_sessions', { p_class: classId })) as number;
}

export interface AssignmentRow {
  id: string;
  class_id: string;
  title: string;
  instructions: string | null;
  type: string;
  max_score: number;
  due_at: string | null;
  content_item_id: string | null;
  late_policy?: 'allow' | 'block';
  attempts_allowed?: number;
  submissions?: { count: number }[];
}

export async function listAssignments(classId: string): Promise<AssignmentRow[]> {
  return unwrap(await supabase.from('assignments').select('*, submissions(count)').eq('class_id', classId).order('due_at', { ascending: false })) as unknown as AssignmentRow[];
}

export async function getAssignment(id: string): Promise<AssignmentRow & { class: { id: string; name: string } | null }> {
  return unwrap(await supabase.from('assignments').select('*, class:classes(id, name)').eq('id', id).single()) as never;
}

export async function createAssignment(a: {
  class_id: string;
  title: string;
  instructions?: string;
  type: string;
  max_score: number;
  due_at?: string | null;
  content_item_id?: string | null;
  late_policy?: 'allow' | 'block';
  attempts_allowed?: number;
}) {
  return unwrap(await supabase.from('assignments').insert(a as never).select('id').single()) as { id: string };
}

export interface SubmissionRow {
  id: string;
  assignment_id: string;
  student_id: string;
  text: string | null;
  files: string[];
  audio_path: string | null;
  ai_feedback: AiFeedback | null;
  ai_score: number | null;
  auto_score?: number | null;
  auto_details?: { id: string; type?: string; prompt?: string; correct: boolean | null; given: unknown }[] | null;
  late?: boolean;
  graded_in_class?: boolean;
  attempts?: number;
  teacher_score: number | null;
  teacher_feedback: string | null;
  teacher_feedback_audio_path: string | null;
  status: string;
  submitted_at: string | null;
  graded_at: string | null;
  student?: { full_name: string } | null;
  assignment?: { title: string; max_score: number; class_id: string; instructions: string | null; type: string } | null;
}

export interface AiFeedback {
  corrected_text?: string;
  errors?: { type: string; original: string; correction: string; explanation: string }[];
  criteria?: Record<string, number>;
  overall_score?: number;
  tips?: string[];
}

export async function listSubmissions(assignmentId: string): Promise<SubmissionRow[]> {
  return unwrap(
    await supabase.from('submissions').select('*, student:profiles!submissions_student_id_fkey(full_name)').eq('assignment_id', assignmentId).order('submitted_at', { ascending: false }),
  ) as unknown as SubmissionRow[];
}

export async function listToGrade(): Promise<SubmissionRow[]> {
  return unwrap(
    await supabase
      .from('submissions')
      .select('*, student:profiles!submissions_student_id_fkey(full_name), assignment:assignments(title, max_score, class_id, instructions, type)')
      .in('status', ['submitted', 'ai_graded'])
      .order('submitted_at')
      .limit(100),
  ) as unknown as SubmissionRow[];
}

export async function getSubmission(id: string): Promise<SubmissionRow> {
  return unwrap(
    await supabase.from('submissions').select('*, student:profiles!submissions_student_id_fkey(full_name), assignment:assignments(title, max_score, class_id, instructions, type)').eq('id', id).single(),
  ) as unknown as SubmissionRow;
}

export async function gradeSubmission(id: string, score: number, feedback: string, audioPath?: string | null) {
  return unwrap(await supabase.rpc('grade_submission', { p_submission: id, p_score: score, p_feedback: feedback, p_audio_path: audioPath ?? undefined }));
}

export interface GradebookRow {
  student_id: string;
  full_name: string;
  attendance_rate: number | null;
  sessions_counted: number;
  grade_avg_pct: number | null;
  grades: { id: string; assessment: string; module: string | null; score: number; max_score: number; date: string }[];
  submissions_done: number;
  submissions_total: number;
  low_modules: string[];
  struggling: boolean;
  reasons: string[];
}

export async function getGradebook(classId: string): Promise<GradebookRow[]> {
  return unwrap(await supabase.rpc('class_gradebook', { p_class: classId })) as unknown as GradebookRow[];
}

export async function addGrade(g: { student_id: string; class_id: string; assessment: string; module?: string | null; score: number; max_score: number }) {
  return unwrap(await supabase.from('grades').insert(g as never));
}

export interface CentreExamRow {
  id: string;
  centre_id: string;
  class_id: string | null;
  type: 'placement' | 'partial' | 'end_of_level' | 'mock';
  title: string | null;
  level: string | null;
  level_key?: string | null;
  date: string;
  start_time: string | null;
  room: string | null;
  max_points_per_module: number;
  /** goethe (standard) / telc / osd; filled from the centre settings when left out */
  format?: ExamFormat | null;
  /** maximum points per module; filled from the centre scale and format when left out */
  module_max?: ModuleMax | null;
  class?: { name: string } | null;
}

export const EXAM_MODULES = ['lesen', 'horen', 'schreiben', 'sprechen'] as const;
export type ExamModule = (typeof EXAM_MODULES)[number];
export type ModuleMax = Record<ExamModule, number>;
export type ExamFormat = 'goethe' | 'telc' | 'osd';
export const EXAM_FORMATS: ExamFormat[] = ['goethe', 'telc', 'osd'];

/** Mirror of app.format_module_max: Goethe / ÖSD the centre scale for each module, telc the B1/B2 points. */
export function formatModuleMax(format: ExamFormat, scale: number): ModuleMax {
  if (format === 'telc') return { lesen: 105, horen: 75, schreiben: 45, sprechen: 75 };
  return { lesen: scale, horen: scale, schreiben: scale, sprechen: scale };
}

/** Maximum per module of an exam (older rows without module_max: the single maximum). */
export function examModuleMax(e: Pick<CentreExamRow, 'max_points_per_module' | 'module_max'>): ModuleMax {
  const m = e.module_max;
  const d = Number(e.max_points_per_module);
  return { lesen: Number(m?.lesen ?? d), horen: Number(m?.horen ?? d), schreiben: Number(m?.schreiben ?? d), sprechen: Number(m?.sprechen ?? d) };
}

type ScoreRow = Record<ExamModule, number | null>;

/**
 * Mirror of app.format_pass. Goethe / ÖSD: overall mark and (optional) minimum per module.
 * telc: written part (Lesen, Hören, Schreiben) and oral part (Sprechen) each reach the pass mark.
 * null while the row is incomplete.
 */
export function formatPass(format: ExamFormat, rule: { pass_mark: number; module_min: number | null }, max: ModuleMax, r: ScoreRow): boolean | null {
  if (EXAM_MODULES.some((m) => r[m] == null)) return null;
  const v = r as Record<ExamModule, number>;
  if (format === 'telc') {
    const written = (100 * (v.lesen + v.horen + v.schreiben)) / (max.lesen + max.horen + max.schreiben);
    return written >= rule.pass_mark && (100 * v.sprechen) / max.sprechen >= rule.pass_mark;
  }
  if (rule.module_min != null && EXAM_MODULES.some((m) => (100 * v[m]) / max[m] < (rule.module_min as number))) return false;
  const sum = EXAM_MODULES.reduce((a, m) => a + v[m], 0);
  const total = EXAM_MODULES.reduce((a, m) => a + max[m], 0);
  return (100 * sum) / total >= rule.pass_mark;
}

export async function listCentreExams(centreId: string): Promise<CentreExamRow[]> {
  return unwrap(await supabase.from('centre_exams').select('*, class:classes(name)').eq('centre_id', centreId).order('date', { ascending: false })) as unknown as CentreExamRow[];
}

export async function createCentreExam(e: Omit<CentreExamRow, 'id' | 'class' | 'max_points_per_module'> & { max_points_per_module?: number }) {
  return unwrap(await supabase.from('centre_exams').insert(e as never).select('id').single()) as { id: string };
}

export interface ExamResultFlags {
  id: string;
  student_id: string;
  lesen: number | null;
  horen: number | null;
  schreiben: number | null;
  sprechen: number | null;
  total: number;
  total_pct: number | null;
  passed: boolean | null;
  low_modules: string[];
  max_points_per_module: number;
  module_max?: ModuleMax | null;
}

export async function getExamWithResults(examId: string) {
  const exam = unwrap(await supabase.from('centre_exams').select('*, class:classes(name)').eq('id', examId).single()) as unknown as CentreExamRow;
  const [results, enr] = await Promise.all([
    supabase.from('exam_results_flags').select('id, student_id, lesen, horen, schreiben, sprechen, total, total_pct, passed, low_modules, max_points_per_module, module_max').eq('centre_exam_id', examId),
    exam.class_id ? supabase.from('enrolments').select('student:profiles(id, full_name)').eq('class_id', exam.class_id) : Promise.resolve({ data: [], error: null }),
  ]);
  const res = unwrap(results) as unknown as ExamResultFlags[];
  const students = (unwrap(enr) as unknown as { student: { id: string; full_name: string } }[]).map((e) => e.student).sort((a, b) => a.full_name.localeCompare(b.full_name));
  return { exam, results: res, students };
}

export async function saveExamResults(examId: string, rows: { student_id: string; lesen: number | null; horen: number | null; schreiben: number | null; sprechen: number | null }[]) {
  return unwrap(await supabase.rpc('save_exam_results', { p_exam: examId, p_rows: rows as never })) as number;
}

/** Client-side mirror of the <60 % flags of exam_results_flags (live while typing); max per module or one for all. */
export function lowModules(r: { lesen: number | null; horen: number | null; schreiben: number | null; sprechen: number | null }, max: number | ModuleMax, threshold = 60): string[] {
  const mx = (m: ExamModule) => (typeof max === 'number' ? max : max[m]);
  return EXAM_MODULES.filter((m) => r[m] != null && mx(m) > 0 && (100 * (r[m] as number)) / mx(m) < threshold);
}

/** Students whose row has one to three scores (all four or none may be saved). */
export function incompleteRows<T extends { student_id: string } & Partial<ScoreRow>>(rows: T[]): string[] {
  return rows.filter((r) => {
    const n = EXAM_MODULES.filter((m) => r[m] != null).length;
    return n > 0 && n < 4;
  }).map((r) => r.student_id);
}
