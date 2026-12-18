/** Book-linked daily exercises (P2-10): the centre's textbook references, private answer keys, homework for the next lesson. */
import type { Table } from '@/lib/sheet';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export type ExerciseKind = 'choice' | 'gap' | 'matching';
export interface KeyItem {
  n: string;
  answer: string[];
}
export interface TreeExercise {
  id: string;
  number: string;
  page: number | null;
  kind: ExerciseKind;
  instructions: string | null;
  options: string[];
  items: number;
  key: KeyItem[] | null;
}
export interface TreeLesson {
  id: string;
  no: number;
  title: string | null;
  audio_path: string | null;
  exercises: TreeExercise[];
}
export interface TextbookTree {
  id: string;
  title: string;
  publisher: string | null;
  isbn: string | null;
  level_id: string | null;
  language: string | null;
  note: string | null;
  can_edit: boolean;
  lessons: TreeLesson[];
}
export interface TextbookList {
  enabled: boolean;
  can_edit: boolean;
  books: { id: string; title: string; publisher: string | null; level_id: string | null; level_name: string | null; lessons: number; keys: number }[];
}

export async function listTextbooks(centreId: string): Promise<TextbookList> {
  return unwrap(await supabase.rpc('list_textbooks', { p_centre: centreId })) as unknown as TextbookList;
}
export async function textbookTree(id: string): Promise<TextbookTree> {
  return unwrap(await supabase.rpc('textbook_tree', { p_textbook: id })) as unknown as TextbookTree;
}
export async function saveTextbook(centreId: string, b: { title: string; publisher?: string; isbn?: string; level_id?: string | null }, id?: string) {
  return unwrap(
    await supabase.rpc('save_textbook', {
      p_centre: centreId,
      p_title: b.title,
      p_publisher: b.publisher as string,
      p_isbn: b.isbn as string,
      p_level: (b.level_id || null) as string,
      p_id: id as string,
    }),
  ) as string;
}
export async function saveLesson(bookId: string, no: number, title: string | null, id?: string) {
  return unwrap(await supabase.rpc('save_textbook_lesson', { p_textbook: bookId, p_no: no, p_title: title as string, p_id: id as string })) as string;
}
export async function saveExercise(
  lessonId: string,
  ex: { number: string; page?: number | null; kind: ExerciseKind; instructions?: string | null; options?: string[] },
  items: KeyItem[] | null,
  id?: string,
) {
  return unwrap(await supabase.rpc('save_textbook_exercise', { p_lesson: lessonId, p_ex: ex as never, p_items: items as never, p_id: id as string })) as string;
}
export async function removeExercise(id: string) {
  unwrap(await supabase.rpc('soft_delete', { p_table: 'textbook_exercises', p_id: id }));
}

export interface ImportRow {
  lesson: string;
  lesson_title?: string;
  exercise: string;
  page?: string;
  kind?: string;
  options?: string;
  instructions?: string;
  item: string;
  answer: string;
}
export type ImportResult =
  | { ok: true; lessons_created: number; exercises_created: number; items: number }
  | { ok: false; errors: { row: number; error: string }[] };
export async function importKeys(bookId: string, rows: ImportRow[]): Promise<ImportResult> {
  return unwrap(await supabase.rpc('import_textbook_keys', { p_textbook: bookId, p_rows: rows as never })) as unknown as ImportResult;
}

const AUDIO_BUCKET = 'textbook-audio';
export async function uploadLessonAudio(centreId: string, lessonId: string, file: { name: string; body: Blob | ArrayBuffer; type?: string }) {
  const ext = (file.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${centreId}/${lessonId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(AUDIO_BUCKET).upload(path, file.body, { contentType: file.type || 'audio/mpeg', upsert: false });
  if (error) throw error;
  unwrap(await supabase.rpc('set_lesson_audio', { p_lesson: lessonId, p_path: path }));
  return path;
}
/** Short-lived link to the centre's lesson audio (bucket is private). */
export async function lessonAudioUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(AUDIO_BUCKET).createSignedUrl(path, 600);
  if (error || !data) throw error ?? new Error('no url');
  return data.signedUrl;
}

export async function createBookHomework(classId: string, exerciseIds: string[], due?: string | null, title?: string) {
  return unwrap(
    await supabase.rpc('create_book_homework', {
      p_class: classId,
      p_exercises: exerciseIds,
      p_due: (due || null) as string,
      p_title: (title || null) as string,
    }),
  ) as { id: string; due_at: string | null; items: number; title: string };
}

export interface HomeworkExercise {
  id: string;
  number: string;
  page: number | null;
  kind: ExerciseKind;
  instructions: string | null;
  options: string[];
  items: string[];
  key: KeyItem[] | null;
}
export type Answers = Record<string, Record<string, string>>;
export interface ItemResult {
  exercise_id: string;
  n: string;
  correct: boolean;
}
export interface BookHomework {
  id: string;
  title: string;
  instructions: string | null;
  due_at: string | null;
  max_score: number;
  class_id: string;
  book: string;
  lesson_no: number;
  lesson_title: string | null;
  audio_path: string | null;
  revealed: boolean;
  closed: boolean;
  submission: { status: string; score: number | null; answers: Answers | null; results: ItemResult[] | null; late: boolean; submitted_at: string } | null;
  exercises: HomeworkExercise[];
}
export async function bookHomework(id: string): Promise<BookHomework> {
  return unwrap(await supabase.rpc('book_homework', { p_assignment: id })) as unknown as BookHomework;
}
export async function submitBookHomework(id: string, answers: Answers) {
  return unwrap(await supabase.rpc('submit_book_homework', { p_assignment: id, p_answers: answers as never })) as {
    submission_id: string;
    score: number;
    max_score: number;
    revealed: boolean;
    results: ItemResult[] | null;
  };
}

// ---------------------------------------------------------------------------------------------------------------
// pure helpers
// ---------------------------------------------------------------------------------------------------------------
/** Key as typed by a teacher: one item per line, "1 = b" or "2: ging | gegangen". */
export function parseKeyText(text: string): { items: KeyItem[]; bad: number[] } {
  const items: KeyItem[] = [];
  const bad: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const m = line.match(/^\s*([^=:]+?)\s*[=:]\s*(.+)$/);
    const answer = m
      ? m[2]
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    if (!m || answer.length === 0) bad.push(i + 1);
    else items.push({ n: m[1].trim(), answer });
  });
  return { items, bad };
}
export function keyText(items: KeyItem[] | null | undefined): string {
  return (items ?? []).map((i) => `${i.n} = ${i.answer.join(' | ')}`).join('\n');
}

const ALIASES: Record<keyof ImportRow, string[]> = {
  lesson: ['lesson', 'lektion', 'lecon', 'leçon', 'unit', 'l'],
  lesson_title: ['lesson_title', 'lesson title', 'titre', 'title', 'titel'],
  exercise: ['exercise', 'ubung', 'übung', 'exercice', 'ex', 'ue', 'ü'],
  page: ['page', 'seite', 's'],
  kind: ['kind', 'type', 'typ'],
  options: ['options', 'optionen', 'choix'],
  instructions: ['instructions', 'consigne', 'aufgabe'],
  item: ['item', 'nr', 'no', 'n°', 'numero', 'numéro', 'nummer', 'question', 'frage'],
  answer: ['answer', 'losung', 'lösung', 'reponse', 'réponse', 'key', 'schlussel', 'schlüssel'],
};
const norm = (s: string) => s.trim().toLowerCase();
/** Rows for import_textbook_keys from a CSV/XLSX table (header names in EN/DE/FR). */
export function keyRowsFromTable(table: Table): { rows: ImportRow[]; missing: (keyof ImportRow)[] } {
  const idx = {} as Record<keyof ImportRow, number>;
  (Object.keys(ALIASES) as (keyof ImportRow)[]).forEach((k) => {
    idx[k] = table.headers.findIndex((h) => ALIASES[k].includes(norm(h)));
  });
  const missing = (['lesson', 'exercise', 'item', 'answer'] as const).filter((k) => idx[k] < 0);
  if (missing.length) return { rows: [], missing: [...missing] };
  const rows = table.rows
    .filter((r) => r.some((c) => c && c.trim()))
    .map((r) => {
      const o = {} as ImportRow;
      (Object.keys(idx) as (keyof ImportRow)[]).forEach((k) => {
        const v = idx[k] >= 0 ? (r[idx[k]] ?? '').trim() : '';
        if (v) o[k] = k === 'kind' ? v.toLowerCase() : v;
      });
      return o;
    });
  return { rows, missing: [] };
}

/** Items still without an answer. */
export function openItems(hw: Pick<BookHomework, 'exercises'>, answers: Answers): number {
  return hw.exercises.reduce((n, x) => n + x.items.filter((i) => !(answers[x.id]?.[i] ?? '').trim()).length, 0);
}
export function resultOf(results: ItemResult[] | null | undefined, exerciseId: string, n: string): boolean | null {
  const r = results?.find((x) => x.exercise_id === exerciseId && x.n === n);
  return r ? r.correct : null;
}
