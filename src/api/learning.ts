import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export type Skill = 'horen' | 'lesen' | 'schreiben' | 'sprechen' | 'grammar' | 'vocab' | 'game' | 'mixed';
export const SKILL_ORDER: Skill[] = ['horen', 'lesen', 'schreiben', 'sprechen', 'grammar', 'vocab'];

export interface CatalogueItem {
  id: string;
  scope: 'global' | 'centre';
  kind: 'lesson' | 'exercise' | 'speaking_topic' | 'game' | 'vocab_list' | 'mock_exam';
  level: string;
  skill: Skill;
  book_ref: string | null;
  title: string;
  is_free_sample: boolean;
  locked: boolean;
  best_pct: number | null;
}

export async function getCatalogue(level: string, centreId: string | null, language = 'de'): Promise<{ level: string; language: string; has_pass: boolean; items: CatalogueItem[] }> {
  return unwrap(await supabase.rpc('learning_catalogue', { p_level: level as never, p_centre: centreId ?? undefined, p_language: language })) as never;
}

export type ExerciseArea = 'grammar' | 'vocab' | 'test';

export interface ExerciseTopic {
  id: string;
  level: string;
  area: ExerciseArea;
  title: string;
  is_free_sample: boolean;
  locked: boolean;
  questions: number;
  best_pct: number | null;
  attempts: number;
}

export interface ExerciseCatalogue {
  language: string;
  level: string | null;
  has_pass: boolean | null;
  /** progress per level: topics done (at least one attempt) and the average best score */
  levels: { level: string; total: number; done: number; avg_pct: number | null }[];
  items: ExerciseTopic[];
}

/** Übungen tab: the platform's own grammar, vocabulary and level tests (never centre homework or books). */
export async function getExerciseCatalogue(level: string | null, language = 'de', centreId: string | null = null): Promise<ExerciseCatalogue> {
  return unwrap(await supabase.rpc('exercise_catalogue', { p_level: (level ?? undefined) as never, p_language: language, p_centre: centreId ?? undefined })) as never;
}

/** Global grammar / vocabulary / test exercises live in the Übungen tab, so the Learn tab leaves them out. */
export function isExerciseTabItem(i: Pick<CatalogueItem, 'scope' | 'kind' | 'skill'>): boolean {
  return i.scope === 'global' && i.kind === 'exercise' && (i.skill === 'grammar' || i.skill === 'vocab' || i.skill === 'mixed');
}

/** Short rule shown above an Übungen topic, in the UI language when available (German otherwise). */
export function ruleText(rule: Record<string, string> | undefined, uiLang: string): string | null {
  if (!rule) return null;
  return rule[uiLang] ?? rule.de ?? null;
}

export interface Question {
  id: string;
  /** Gesamttest: which part of the level the question checks */
  area?: 'grammar' | 'vocab';
  /** mcq = single choice · multi = several correct options · gap = text · text = open answer (teacher grades) */
  type: 'mcq' | 'multi' | 'gap' | 'text';
  prompt: string;
  options?: string[];
}

/** German content: the phrase is `de`, translations fr/en. Other languages: the phrase is `text`, translations fr/en/de. */
export interface LessonPhrase {
  text?: string;
  de?: string;
  fr?: string;
  en?: string;
}
/** The phrase in the course language. */
export const phraseText = (p: LessonPhrase) => p.text ?? p.de ?? '';
/** Translation for the UI language; none when the UI language is the course language. */
export function phraseTranslation(p: LessonPhrase, uiLang: string, courseLang: string | null | undefined): string | undefined {
  const course = courseLang ?? 'de';
  if (uiLang === course) return undefined;
  return (p as Record<string, string | undefined>)[uiLang] ?? p.fr ?? p.en;
}

export interface ContentItem {
  id: string;
  scope: 'global' | 'centre';
  centre_id: string | null;
  kind: CatalogueItem['kind'];
  level: string;
  /** course language of the content (de, en, …) */
  language?: string | null;
  skill: Skill;
  book_ref: string | null;
  title: string;
  is_free_sample: boolean;
  body: {
    sections?: { heading: string; text: string; examples?: LessonPhrase[] }[];
    vocab?: LessonPhrase[];
    script?: string;
    text?: string;
    questions?: Question[];
    task?: string;
    min_words?: number;
    situation?: string;
    starter_questions?: string[];
    target_minutes?: number;
    /** Übungen: short rule per language (de, fr, en) */
    rule?: Record<string, string>;
    set?: string;
    area?: ExerciseArea;
  };
}

/** null = not visible (locked by the level pass, or another centre's content). */
export async function getItem(id: string): Promise<ContentItem | null> {
  return unwrap(
    await supabase.from('content_items').select('id, scope, centre_id, kind, level, language, skill, book_ref, title, is_free_sample, body').eq('id', id).maybeSingle(),
  ) as ContentItem | null;
}

export interface ExerciseResult {
  attempt_id: string;
  score: number;
  max_score: number;
  pct: number;
  /** correct is null for open (text) questions; expected/explanation are missing on homework before the deadline */
  details: { id: string; type?: string; correct: boolean | null; given: unknown; expected?: unknown; explanation?: string | null }[];
  script: string | null;
}

export type Answers = Record<string, number | number[] | string>;

export async function submitExercise(id: string, answers: Answers, centreId: string | null): Promise<ExerciseResult> {
  return unwrap(await supabase.rpc('submit_exercise', { p_item: id, p_answers: answers as never, p_centre: centreId ?? undefined })) as unknown as ExerciseResult;
}

export interface WritingError {
  type: string;
  original: string;
  correction: string;
  explanation: string;
}
export interface WritingFeedback {
  corrected_text: string;
  errors: WritingError[];
  criteria: { task: number; coherence: number; vocabulary: number; grammar: number };
  overall: number;
  tips: string[];
}

export function correctWriting(input: { content_item_id?: string; submission_id?: string; text?: string; lang: string; centre_id?: string | null }) {
  return callFunction<{ feedback: WritingFeedback; ai_score: number | null; mistakes_added: number; remaining_today: number }>('ai-correct-writing', {
    ...input,
    centre_id: input.centre_id ?? undefined,
  });
}

export interface SpeakingCorrection {
  original: string;
  correction: string;
  explanation: string;
}
export interface SpeakingSummary {
  strengths: string[];
  errors: WritingError[];
  vocabulary: { de: string; translation: string }[];
  score: number;
}

export const speaking = {
  start: (topicId: string, lang: string, centreId?: string | null) =>
    callFunction<{ session_id: string; reply: string; quota: { free_tier: boolean; used: number; limit: number } }>('ai-speaking', {
      action: 'start',
      topic_item_id: topicId,
      lang,
      centre_id: centreId ?? undefined,
    }),
  turn: (sessionId: string, transcript: string, lang: string) =>
    callFunction<{ reply: string; correction: SpeakingCorrection | null; turns: number }>('ai-speaking', { action: 'turn', session_id: sessionId, transcript, lang }),
  finish: (sessionId: string, lang: string) => callFunction<{ summary: SpeakingSummary }>('ai-speaking', { action: 'finish', session_id: sessionId, lang }),
};

export async function getSpeakingQuota(level: string, language = 'de'): Promise<{ unlimited: boolean; used: number; limit: number }> {
  return unwrap(await supabase.rpc('speaking_quota', { p_level: level as never, p_language: language })) as never;
}

export interface Mistake {
  id: string;
  source: string;
  error_type: string | null;
  original: string;
  correction: string;
  explanation: string | null;
  context: string | null;
  level: string | null;
  language?: string;
  created_at: string;
  next_review_at: string;
  review_count: number;
}

export async function listMistakes(profileId: string): Promise<Mistake[]> {
  return unwrap(
    await supabase
      .from('mistakes')
      .select('id, source, error_type, original, correction, explanation, context, level, language, created_at, next_review_at, review_count')
      .eq('profile_id', profileId)
      .is('resolved_at', null)
      .order('created_at', { ascending: false })
      .limit(200),
  ) as Mistake[];
}

export async function resolveMistake(id: string): Promise<void> {
  unwrap(await supabase.from('mistakes').update({ resolved_at: new Date().toISOString() } as never).eq('id', id).select('id'));
}

// --- centre layer authoring --------------------------------------------------------
export async function listCentreContent(centreId: string): Promise<CatalogueItem[]> {
  return unwrap(
    await supabase
      .from('content_items')
      .select('id, scope, kind, level, skill, book_ref, title, is_free_sample')
      .eq('scope', 'centre')
      .eq('centre_id', centreId)
      .is('deleted_at', null)
      .order('level')
      .order('title'),
  ) as never;
}

export async function saveContentItem(item: Record<string, unknown>, answers: Record<string, unknown> | null): Promise<string> {
  return unwrap(await supabase.rpc('save_content_item', { p_item: item as never, p_answers: (answers ?? undefined) as never })) as string;
}
