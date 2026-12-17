import type { TFunction } from 'i18next';

import type { AnswerKey, ExerciseBody } from '@/api/assignments';
import { supabase } from '@/lib/supabase';
import { uploadFile, type PickedFile } from '@/lib/upload';
import { unwrap } from '@/lib/useAsync';

export type BookStatus = 'draft' | 'published' | 'archived';
export const BOOK_STATUS_COLORS: Record<BookStatus, string> = { draft: '#6B7280', published: '#0F9D58', archived: '#B45309' };

export interface Book {
  id: string;
  title: string;
  subtitle: string | null;
  publisher: string | null;
  edition: string | null;
  isbn: string | null;
  language: string;
  scheme: string;
  level_key: string;
  level_label: string;
  description: string | null;
  status: BookStatus;
  pages: number;
  exercises: number;
  media: number;
  /** admin list */
  centres?: number;
  /** my_books */
  levels?: string[];
  /** class_books: assigned to the class level */
  for_level?: boolean;
}

/** Page content: simple blocks (rendered by BookPageView) */
export type Block =
  | { type: 'heading'; text: string }
  | { type: 'text'; text: string }
  | { type: 'dialogue'; lines: { speaker: string; text: string }[] }
  | { type: 'vocab'; items: Record<string, string>[] };

export interface PageMedia {
  id: string;
  kind: 'audio' | 'image';
  code: string | null;
  title: string | null;
  transcript?: string | null;
  page_no?: number | null;
}

export interface PageExercise {
  id: string;
  exercise_no: string | null;
  title: string;
  skill: string;
  questions: number;
  body: ExerciseBody;
  best_pct?: number | null;
  /** admin only */
  answers?: AnswerKey | null;
}

export interface BookPage {
  book_id: string;
  page_no: number;
  exists: boolean;
  label: string | null;
  title: string | null;
  body: { blocks?: Block[] };
  prev?: number | null;
  next?: number | null;
  media: PageMedia[];
  exercises: PageExercise[];
}

export interface TocEntry {
  page_no: number;
  label: string | null;
  title: string | null;
  exercises: number;
  media: number;
}

export interface AdminBookDetail extends Omit<Book, 'pages' | 'media'> {
  assignments: { id: string; centre_id: string; centre_name: string; level_id: string; level_label: string; active: boolean }[];
  candidate_levels: { level_id: string; centre_id: string; centre_name: string; level_label: string; same_level: boolean }[];
  pages: { id: string; page_no: number; label: string | null; title: string | null; blocks: number; exercises: number; missing_keys: number }[];
  media: PageMedia[];
}

const rpc = async <T>(fn: string, args?: Record<string, unknown>): Promise<T> => unwrap(await supabase.rpc(fn as never, args as never)) as unknown as T;

// --- reading -----------------------------------------------------------------------------
export const myBooks = (centreId: string) => rpc<Book[]>('my_books', { p_centre: centreId });
export const classBooks = (classId: string) => rpc<Book[]>('class_books', { p_class: classId });
export const bookToc = (bookId: string) => rpc<Book & { toc: TocEntry[] }>('book_toc', { p_book: bookId });
export const bookPage = (bookId: string, page: number) => rpc<BookPage>('book_page', { p_book: bookId, p_page: page });
export const bundleBookExercises = (classId: string, items: string[], title: string) => rpc<string>('bundle_book_exercises', { p_class: classId, p_items: items, p_title: title });

// --- platform ----------------------------------------------------------------------------
export const adminBooks = () => rpc<Book[]>('admin_books');
export const adminSaveBook = (p: Partial<Book> & { id?: string }) => rpc<string>('admin_save_book', { p });
export const adminBookDetail = (id: string) => rpc<AdminBookDetail>('admin_book_detail', { p_book: id });
export const adminBookPage = (id: string, page: number) => rpc<BookPage>('admin_book_page', { p_book: id, p_page: page });
export const adminSaveBookPage = (id: string, page: number, p: { label?: string | null; title?: string | null; body?: { blocks: Block[] } }) =>
  rpc<string>('admin_save_book_page', { p_book: id, p_page: page, p });
export const adminSaveBookExercise = (
  id: string,
  page: number,
  item: { id?: string; exercise_no?: string | null; title?: string; skill?: string; body: ExerciseBody; sort?: number },
  answers: AnswerKey | null,
) => rpc<string>('admin_save_book_exercise', { p_book: id, p_page: page, p_item: item, p_answers: answers });
export const adminDeleteBookItem = (kind: 'page' | 'exercise' | 'media', id: string) => rpc<void>('admin_delete_book_item', { p_kind: kind, p_id: id });
export const adminAssignBook = (centreId: string, bookId: string, levelId: string, active = true) =>
  rpc<string>('admin_assign_book', { p_centre: centreId, p_book: bookId, p_level: levelId, p_active: active });
export const adminImportBook = (id: string, data: unknown) => rpc<{ pages: number; exercises: number; with_keys: number }>('admin_import_book', { p_book: id, p_data: data });

/** Upload an audio/image file under books/<book id>/ and register it. */
export async function adminUploadBookMedia(bookId: string, file: PickedFile, meta: { code?: string; title?: string; page_no?: number | null; transcript?: string }) {
  const path = await uploadFile('content', `books/${bookId}`, file);
  return rpc<string>('admin_add_book_media', { p_book: bookId, p: { ...meta, kind: file.isImage ? 'image' : 'audio', storage_path: path } });
}

// --- pure helpers (unit-tested) ---------------------------------------------------------------

/**
 * Page text format of the editor ⇄ blocks:
 *   "# Heading" · "Name: line" (consecutive lines = one dialogue) · "de = fr = en" (vocabulary) · other paragraphs = text.
 */
export function textToBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  for (const para of src.replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = para.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.length === 1 && lines[0].startsWith('# ')) {
      blocks.push({ type: 'heading', text: lines[0].slice(2).trim() });
    } else if (lines.every((l) => /^[^:=]{1,30}:\s+\S/.test(l))) {
      blocks.push({ type: 'dialogue', lines: lines.map((l) => ({ speaker: l.slice(0, l.indexOf(':')).trim(), text: l.slice(l.indexOf(':') + 1).trim() })) });
    } else if (lines.every((l) => l.includes(' = '))) {
      blocks.push({
        type: 'vocab',
        items: lines.map((l) => {
          const [de, fr, en] = l.split(' = ').map((x) => x.trim());
          return { de, ...(fr ? { fr } : {}), ...(en ? { en } : {}) };
        }),
      });
    } else {
      blocks.push({ type: 'text', text: lines.join('\n') });
    }
  }
  return blocks;
}

export function blocksToText(blocks: Block[] | undefined): string {
  return (blocks ?? [])
    .map((b) => {
      if (b.type === 'heading') return `# ${b.text}`;
      if (b.type === 'dialogue') return b.lines.map((l) => `${l.speaker}: ${l.text}`).join('\n');
      if (b.type === 'vocab') return b.items.map((i) => [i.de, i.fr, i.en].filter(Boolean).join(' = ')).join('\n');
      return b.text;
    })
    .join('\n\n');
}

/** Plain text of a page (AI source for drafting exercises). */
export function pagePlainText(blocks: Block[] | undefined): string {
  return blocksToText(blocks).replace(/^# /gm, '');
}

/** Validate an import file before sending; returns an error key or the parsed data. */
export function parseImport(src: string): { ok: true; data: { pages: unknown[] }; pages: number; exercises: number } | { ok: false; error: 'json' | 'pages' | 'page_no' } {
  let d: unknown;
  try {
    d = JSON.parse(src);
  } catch {
    return { ok: false, error: 'json' };
  }
  const pages = (d as { pages?: unknown }).pages;
  if (!Array.isArray(pages)) return { ok: false, error: 'pages' };
  if (pages.some((p) => !Number.isInteger((p as { page_no?: unknown }).page_no) || ((p as { page_no: number }).page_no ?? 0) < 1)) return { ok: false, error: 'page_no' };
  const exercises = pages.reduce((n: number, p) => n + (((p as { exercises?: unknown[] }).exercises ?? []) as unknown[]).length, 0);
  return { ok: true, data: { pages }, pages: pages.length, exercises };
}

/** Default assignment title for exercises of a page: "Book p. 10 ex. 1–2". */
export function bookAssignmentTitle(book: string, page: number, nos: (string | null)[], t: TFunction): string {
  const n = nos.filter(Boolean) as string[];
  const ex = n.length === 0 ? '' : n.length === 1 ? ` ${t('books.ex_short')} ${n[0]}` : ` ${t('books.ex_short')} ${n.join(', ')}`;
  return `${book} ${t('books.page_short')} ${page}${ex}`;
}
