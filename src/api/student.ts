import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

import type { ScheduleSlot } from './types';

export interface StudentHomeData {
  enrolments: {
    id: string;
    class_id: string;
    name: string;
    room: string | null;
    schedule: ScheduleSlot[];
    start_date: string;
    end_date: string;
    level_id: string;
    /** CEFR equivalent (null for HSK / custom levels) */
    level: string | null;
    language?: string;
    level_key?: string;
    level_label?: string;
    /** false when the app has no content yet for this language/level (no level pass) */
    has_app_content?: boolean;
    price_app_pass: number;
    teacher: string | null;
  }[];
  next_sessions: { id: string; date: string; start_time: string; end_time: string; class_name: string; room: string | null; topic: string | null }[];
  announcements: { id: string; title: string; body: string; published_at: string }[];
  balance: { total_due: number; total_paid: number; balance: number; overdue_amount: number; overdue_fees: number; oldest_overdue_date: string | null } | null;
  attendance: { total: number; present: number; rate: number | null };
  grades: { assessment: string; module: string | null; score: number; max_score: number; date: string }[];
  assignments: {
    id: string;
    title: string;
    type: string;
    due_at: string | null;
    max_score: number;
    submission_status: string | null;
    score: number | null;
    state?: import('./assignments').SubmissionState;
    late?: boolean;
    late_policy?: 'allow' | 'block';
    class_name?: string;
  }[];
  passes: { id: string; level_id: string; status: 'active' | 'pending'; expires_at: string | null; level: string | null; language?: string; level_key?: string }[];
  unread_notifications: number;
  target_exam: import('./exams').TargetExam | null;
}

export async function getStudentHome(centreId: string): Promise<StudentHomeData> {
  return unwrap(await supabase.rpc('student_home', { p_centre: centreId })) as unknown as StudentHomeData;
}

export interface MySubmission {
  id: string;
  text: string | null;
  files: string[];
  audio_path: string | null;
  status: string;
  teacher_score: number | null;
  teacher_feedback: string | null;
  teacher_feedback_audio_path: string | null;
  ai_feedback: unknown;
  ai_score: number | null;
  auto_score?: number | null;
  late?: boolean;
  attempts?: number;
  submitted_at: string | null;
}

export async function getMySubmission(assignmentId: string, profileId: string): Promise<MySubmission | null> {
  return unwrap(
    await supabase
      .from('submissions')
      .select('id, text, files, audio_path, status, teacher_score, teacher_feedback, teacher_feedback_audio_path, ai_feedback, ai_score, auto_score, late, attempts, submitted_at')
      .eq('assignment_id', assignmentId)
      .eq('student_id', profileId)
      .maybeSingle(),
  ) as MySubmission | null;
}

export async function saveSubmission(input: {
  id?: string;
  assignment_id: string;
  student_id: string;
  text: string | null;
  files: string[];
  audio_path: string | null;
}): Promise<{ id: string }> {
  const row = { text: input.text, files: input.files, audio_path: input.audio_path, status: 'submitted', submitted_at: new Date().toISOString() };
  if (input.id) return unwrap(await supabase.from('submissions').update(row as never).eq('id', input.id).select('id').single()) as { id: string };
  return unwrap(
    await supabase.from('submissions').insert({ ...row, assignment_id: input.assignment_id, student_id: input.student_id } as never).select('id').single(),
  ) as { id: string };
}

export interface LevelInfo {
  id: string;
  code: string | null;
  language?: string;
  level_key?: string;
  name: string | null;
  price_app_pass: number;
}

export async function getLevel(levelId: string): Promise<LevelInfo> {
  return unwrap(await supabase.from('levels').select('id, code, name, price_app_pass, language, level_key').eq('id', levelId).single()) as LevelInfo;
}

export interface StartPassResult {
  app_pass_id: string;
  payment_id: string;
  amount: number;
  currency: 'XAF';
  provider: string;
  status: string;
  instructions?: string;
  redirect_url?: string | null;
}

export function startLevelPass(levelId: string, phone?: string, method?: 'mock' | 'momo' | 'orange'): Promise<StartPassResult> {
  return callFunction<StartPassResult>('level-pass', { action: 'start', level_id: levelId, phone: phone || undefined, method });
}

export interface PassStatus {
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  amount: number;
  app_pass: { id: string; status: string; expires_at: string | null; level_id: string } | null;
}

export function getPassStatus(paymentId: string): Promise<PassStatus> {
  return callFunction<PassStatus>('level-pass', { action: 'status', payment_id: paymentId });
}

/** Poll the payment until it leaves `pending` (mock provider confirms within seconds). */
export async function waitForPass(paymentId: string, opts: { intervalMs?: number; timeoutMs?: number; sleep?: (ms: number) => Promise<void> } = {}): Promise<PassStatus> {
  const interval = opts.intervalMs ?? 1500;
  const timeout = opts.timeoutMs ?? 120000;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let waited = 0;
  for (;;) {
    const s = await getPassStatus(paymentId);
    if (s.status !== 'pending' || waited >= timeout) return s;
    await sleep(interval);
    waited += interval;
  }
}
