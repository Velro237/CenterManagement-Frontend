import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import { callFunction } from '@/lib/functions';

export type GameKey = 'der_die_das' | 'sentence' | 'conjugation' | 'dictation';

export async function submitGameScore(input: {
  game: GameKey;
  score: number;
  max: number;
  durationMs: number;
  level?: string | null;
  centreId?: string | null;
  missed?: { kind: 'noun' | 'vocab' | 'verb'; front: string; back: string; hint?: string }[];
}): Promise<{ id: string; cards_added: number; best: number }> {
  return unwrap(
    await supabase.rpc('submit_game_score', {
      p_game: input.game,
      p_score: input.score,
      p_max: input.max,
      p_duration_ms: input.durationMs,
      p_level: (input.level ?? undefined) as never,
      p_centre: input.centreId ?? undefined,
      p_missed: (input.missed ?? []) as never,
    }),
  ) as never;
}

export interface ReviewItem {
  source: 'mistake' | 'card';
  id: string;
  front: string;
  back: string;
  wrong: string | null;
  hint: string | null;
  kind: string | null;
}

export async function getReviewQueue(limit = 20): Promise<{ items: ReviewItem[]; due_total: number }> {
  return unwrap(await supabase.rpc('review_queue', { p_limit: limit })) as never;
}

export async function answerReview(source: ReviewItem['source'], id: string, quality: number): Promise<{ interval_days: number }> {
  return unwrap(await supabase.rpc('review_answer', { p_source: source, p_id: id, p_quality: quality })) as never;
}

export interface SkillReadiness {
  score: number | null;
  mock: number | null;
  practice: number | null;
}
export interface Readiness {
  level: string;
  skills: Record<'horen' | 'lesen' | 'schreiben' | 'sprechen', SkillReadiness>;
  overall: number | null;
  complete: boolean;
  ready: boolean;
  last_mock: { total_pct: number; passed: boolean; at: string } | null;
}

export async function getReadiness(level: string, profileId?: string, language = 'de'): Promise<Readiness> {
  return unwrap(await supabase.rpc('readiness', { p_level: level as never, p_profile: profileId ?? undefined, p_language: language })) as never;
}

// --- mock exams -------------------------------------------------------------------
export type MockModule = 'horen' | 'lesen' | 'schreiben' | 'sprechen';
export const MOCK_MODULES: MockModule[] = ['horen', 'lesen', 'schreiben', 'sprechen'];

export interface ModuleResult {
  score: number;
  max: number;
  pct: number;
  late: boolean;
  details?: unknown;
}
export interface MockStart {
  attempt_id: string;
  started_at: string;
  deadline_at: string;
  modules: Partial<Record<MockModule, ModuleResult>>;
}

export async function startMock(itemId: string, centreId: string | null): Promise<MockStart> {
  return unwrap(await supabase.rpc('start_mock_exam', { p_item: itemId, p_centre: centreId ?? undefined })) as never;
}

export async function submitMockModule(attemptId: string, module: 'horen' | 'lesen', answers: import('./learning').Answers): Promise<ModuleResult> {
  return unwrap(await supabase.rpc('submit_mock_module', { p_attempt: attemptId, p_module: module, p_answers: answers as never })) as never;
}

export async function gradeMockModule(attemptId: string, module: 'schreiben' | 'sprechen', text: string, lang: string) {
  return callFunction<{ module: string; result: ModuleResult }>('mock-exam-grade', { attempt_id: attemptId, module, text, lang });
}

export async function finishMock(attemptId: string): Promise<{ total_pct: number; passed: boolean; low_modules: MockModule[]; modules: Partial<Record<MockModule, ModuleResult>> }> {
  return unwrap(await supabase.rpc('finish_mock_exam', { p_attempt: attemptId })) as never;
}

export interface StudentReadiness {
  student_id: string;
  overall: number | null;
  ready: boolean;
  complete: boolean;
}

export async function getClassReadiness(classId: string): Promise<StudentReadiness[]> {
  return unwrap(await supabase.rpc('class_readiness', { p_class: classId })) as never;
}
