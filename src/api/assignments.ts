import type { ExerciseResult, Question } from '@/api/learning';
import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import { isIsoDate } from '@/lib/format';

/** open = not handed in, deadline ahead · missing = deadline passed without hand-in */
export type SubmissionState = 'open' | 'missing' | 'draft' | 'submitted' | 'ai_graded' | 'auto_graded' | 'graded' | 'returned';

export const STATE_COLORS: Record<SubmissionState, string> = {
  open: '#1565C0',
  missing: '#C62828',
  draft: '#6B7280',
  submitted: '#B45309',
  ai_graded: '#B45309',
  auto_graded: '#0F766E',
  graded: '#0F9D58',
  returned: '#0F9D58',
};

export interface AssignmentStat {
  id: string;
  title: string;
  type: string;
  class_id: string;
  class_name: string;
  due_at: string | null;
  max_score: number;
  late_policy: 'allow' | 'block';
  students: number;
  handed_in: number;
  missing: number;
  late: number;
  to_grade: number;
  avg_pct: number | null;
}

export interface OverviewStudent {
  student_id: string;
  full_name: string;
  submission_id: string | null;
  state: SubmissionState;
  late: boolean;
  submitted_at: string | null;
  auto_score: number | null;
  ai_score: number | null;
  teacher_score: number | null;
  score: number | null;
  in_class: boolean;
  has_text: boolean;
  files: number;
  has_audio: boolean;
  attempts: number;
}

export interface AssignmentOverview {
  assignment: {
    id: string;
    title: string;
    instructions: string | null;
    type: string;
    max_score: number;
    due_at: string | null;
    late_policy: 'allow' | 'block';
    attempts_allowed: number;
    class_id: string;
    class_name: string;
    content_item_id: string | null;
    item_title: string | null;
    closed: boolean;
  };
  counts: {
    students: number;
    handed_in: number;
    missing: number;
    open: number;
    late: number;
    to_grade: number;
    scored: number;
    avg_pct: number | null;
  };
  students: OverviewStudent[];
}

export async function assignmentStats(classId?: string | null): Promise<AssignmentStat[]> {
  return unwrap(await supabase.rpc('assignment_stats', { p_class: classId ?? undefined })) as unknown as AssignmentStat[];
}

export async function assignmentOverview(id: string): Promise<AssignmentOverview> {
  return unwrap(await supabase.rpc('assignment_overview', { p_assignment: id })) as unknown as AssignmentOverview;
}

export async function gradeInClass(id: string, rows: { student_id: string; score: number; feedback?: string }[]): Promise<number> {
  return unwrap(
    await supabase.rpc('grade_in_class', {
      p_assignment: id,
      p_rows: rows as never,
    }),
  ) as number;
}

export async function confirmAutoScores(id: string): Promise<number> {
  return unwrap(await supabase.rpc('confirm_auto_scores', { p_assignment: id })) as number;
}

export interface AssignableExercise {
  id: string;
  scope: 'global' | 'centre';
  title: string;
  skill: string;
  book_ref: string | null;
  questions: number;
  is_free_sample: boolean;
  published: boolean;
}

export async function assignableExercises(classId: string): Promise<AssignableExercise[]> {
  return unwrap(await supabase.rpc('assignable_exercises', { p_class: classId })) as unknown as AssignableExercise[];
}

export interface ExerciseBody {
  questions: Question[];
  text?: string;
}
export type AnswerKey = Record<string, number | number[] | string[]>;

export async function saveAssignmentExercise(classId: string, title: string, body: ExerciseBody, answers: AnswerKey, itemId?: string): Promise<string> {
  return unwrap(
    await supabase.rpc('save_assignment_exercise', {
      p_class: classId,
      p_title: title,
      p_body: body as never,
      p_answers: answers as never,
      p_item: itemId,
    }),
  ) as string;
}

export interface AssignmentContent {
  id: string;
  title: string;
  kind: string;
  skill: string;
  locked: boolean;
  level?: string;
  language?: string;
  scope?: 'global' | 'centre';
  centre_id?: string | null;
  book_ref?: string | null;
  is_free_sample?: boolean;
  body?: ExerciseBody & { script?: string };
}

export async function assignmentContent(id: string): Promise<AssignmentContent | null> {
  return unwrap(await supabase.rpc('assignment_content', { p_assignment: id })) as unknown as AssignmentContent | null;
}

export interface AssignmentExerciseResult extends ExerciseResult {
  submission_id: string;
  auto_score: number | null;
  assignment_max: number;
  open: number;
  status: string;
  attempts_left: number;
  revealed: boolean;
}

export async function submitAssignmentExercise(id: string, answers: Record<string, unknown>): Promise<AssignmentExerciseResult> {
  return unwrap(
    await supabase.rpc('submit_assignment_exercise', {
      p_assignment: id,
      p_answers: answers as never,
    }),
  ) as unknown as AssignmentExerciseResult;
}

export type QuestionType = 'mcq' | 'multi' | 'gap' | 'text';
export interface ExerciseDraft {
  title: string;
  instructions: string;
  questions: Question[];
  answers: AnswerKey;
}
export interface WritingDraft {
  title: string;
  instructions: string;
  min_words?: number;
}

export function draftAssignment(input: {
  class_id?: string;
  /** platform team: drafts for a digital book page */
  book_id?: string;
  mode: 'exercise' | 'writing' | 'answers';
  topic?: string;
  source_text?: string;
  count?: number;
  types?: QuestionType[];
  /** mode answers: questions without key */
  questions?: Question[];
  lang: string;
}): Promise<{ mode: 'exercise' | 'writing' | 'answers'; draft: ExerciseDraft | WritingDraft | { answers: AnswerKey }; remaining_today: number }> {
  return callFunction('ai-draft-assignment', input);
}

// ---------------------------------------------------------------------------
// Pure helpers (unit-tested)
// ---------------------------------------------------------------------------

/** Editable question as the teacher sees it (correct answers inline). */
export interface EditableQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options: string[];
  /** mcq: one index · multi: several */
  correct: number[];
  /** gap: accepted spellings, comma separated */
  accepted: string;
}

export function blankQuestion(n: number, type: QuestionType = 'mcq'): EditableQuestion {
  return {
    id: `q${n}`,
    type,
    prompt: '',
    options: type === 'mcq' || type === 'multi' ? ['', ''] : [],
    correct: [],
    accepted: '',
  };
}

/** Problems that block saving (keys for i18n: assignments.q_error.*). */
export function questionProblems(qs: EditableQuestion[]): { id: string; problem: 'prompt' | 'options' | 'correct' | 'accepted' }[] {
  const out: {
    id: string;
    problem: 'prompt' | 'options' | 'correct' | 'accepted';
  }[] = [];
  for (const q of qs) {
    if (!q.prompt.trim()) out.push({ id: q.id, problem: 'prompt' });
    if (q.type === 'mcq' || q.type === 'multi') {
      const filled = q.options.filter((o) => o.trim());
      if (filled.length < 2 || filled.length !== q.options.length) out.push({ id: q.id, problem: 'options' });
      if (q.type === 'mcq' ? q.correct.length !== 1 : q.correct.length < 1) out.push({ id: q.id, problem: 'correct' });
    }
    if (q.type === 'gap' && !q.accepted.split(',').some((s) => s.trim())) out.push({ id: q.id, problem: 'accepted' });
  }
  return out;
}

/** Editor state → content body + answer key (ids renumbered q1..qn). */
export function toBodyAndKey(qs: EditableQuestion[], text?: string): { body: ExerciseBody; answers: AnswerKey } {
  const questions: Question[] = [];
  const answers: AnswerKey = {};
  qs.forEach((q, i) => {
    const id = `q${i + 1}`;
    const base: Question = { id, type: q.type, prompt: q.prompt.trim() };
    if (q.type === 'mcq' || q.type === 'multi') base.options = q.options.map((o) => o.trim());
    questions.push(base);
    if (q.type === 'mcq') answers[id] = q.correct[0];
    if (q.type === 'multi') answers[id] = [...q.correct].sort((a, b) => a - b);
    if (q.type === 'gap')
      answers[id] = q.accepted
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
  });
  return {
    body: text?.trim() ? { questions, text: text.trim() } : { questions },
    answers,
  };
}

/** AI draft → editor state. */
export function fromDraft(d: ExerciseDraft): EditableQuestion[] {
  return d.questions.map((q) => {
    const a = d.answers[q.id];
    const type = (q.type ?? 'mcq') as QuestionType;
    return {
      id: q.id,
      type,
      prompt: q.prompt,
      options: q.options ?? [],
      correct: type === 'mcq' && typeof a === 'number' ? [a] : type === 'multi' && Array.isArray(a) ? (a as number[]) : [],
      accepted: type === 'gap' ? (Array.isArray(a) ? (a as string[]).join(', ') : typeof a === 'string' ? a : '') : '',
    };
  });
}

/** "YYYY-MM-DD" + "HH:MM" (local time) → ISO timestamp, or null when invalid. */
export function dueIso(date: string, time: string): string | null {
  if (!isIsoDate(date) || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const [h, m] = time.split(':').map(Number);
  if (h > 23 || m > 59) return null;
  const d = new Date(`${date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Remaining time until the deadline, rounded for display: {unit, n} or 'passed'. */
export function timeLeft(dueAt: string | null, now = new Date()): { unit: 'days' | 'hours' | 'minutes'; n: number } | 'passed' | null {
  if (!dueAt) return null;
  const ms = new Date(dueAt).getTime() - now.getTime();
  if (ms <= 0) return 'passed';
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return { unit: 'minutes', n: minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return { unit: 'hours', n: hours };
  return { unit: 'days', n: Math.floor(hours / 24) };
}

export type OverviewFilter = 'all' | 'missing' | 'to_grade' | 'late';

export function filterStudents(rows: OverviewStudent[], f: OverviewFilter): OverviewStudent[] {
  if (f === 'missing') return rows.filter((r) => r.state === 'missing' || r.state === 'open');
  if (f === 'to_grade') return rows.filter((r) => r.state === 'submitted' || r.state === 'ai_graded' || r.state === 'auto_graded');
  if (f === 'late') return rows.filter((r) => r.late);
  return rows;
}

/** Quick entry rows: only filled, valid scores (0..max). Returns null if any filled value is invalid. */
export function inClassRows(values: Record<string, string>, max: number): { student_id: string; score: number }[] | null {
  const out: { student_id: string; score: number }[] = [];
  for (const [id, raw] of Object.entries(values)) {
    const v = raw.trim().replace(',', '.');
    if (!v) continue;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > max) return null;
    out.push({ student_id: id, score: n });
  }
  return out;
}

/** Answer key state of editor questions: complete (all auto questions solved), none (no solution yet) or partial. */
export function keyCompleteness(qs: EditableQuestion[]): 'complete' | 'none' | 'partial' {
  const auto = qs.filter((q) => q.type !== 'text');
  const solved = auto.filter((q) => (q.type === 'gap' ? q.accepted.split(',').some((s) => s.trim()) : q.type === 'mcq' ? q.correct.length === 1 : q.correct.length > 0));
  if (solved.length === auto.length) return 'complete';
  return solved.length === 0 ? 'none' : 'partial';
}
