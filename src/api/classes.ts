import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { ClassRow, LevelRow, ScheduleSlot } from './types';
import { uiLanguage, type Language } from '@/i18n';

export async function listLevels(centreId: string): Promise<LevelRow[]> {
  return unwrap(await supabase.from('levels').select('*').eq('centre_id', centreId).is('deleted_at', null).order('language').order('sort').order('level_key')) as unknown as LevelRow[];
}

/** German levels A1–C2 are always offered: adds the missing ones (staff), returns how many were added. */
export async function ensureCefrLevels(centreId: string): Promise<number> {
  return unwrap(await supabase.rpc('ensure_cefr_levels', { p_centre: centreId })) as number;
}
export const CEFR_KEYS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

export async function updateLevel(id: string, patch: Partial<LevelRow>) {
  return unwrap(await supabase.from('levels').update(patch as never).eq('id', id));
}

export async function createLevel(centreId: string, l: Partial<LevelRow>) {
  return unwrap(await supabase.from('levels').insert({ centre_id: centreId, ...l } as never));
}

export interface SchemeItem {
  scheme: string;
  key: string;
  label: string;
  sort: number;
  cefr: string | null;
}
export interface LanguageRow {
  code: string;
  names: Record<string, string>;
  default_scheme: string;
}
export interface SchemeRow {
  code: string;
  names: Record<string, string>;
  custom: boolean;
}
/** Platform catalogues (public): languages, level schemes and their levels. */
export async function getLevelCatalogue(): Promise<{ languages: LanguageRow[]; schemes: SchemeRow[]; items: SchemeItem[] }> {
  const [languages, schemes, items] = await Promise.all([
    supabase.from('languages').select('code, names, default_scheme').eq('active', true).order('sort'),
    supabase.from('level_schemes').select('code, names, custom').order('code'),
    supabase.from('level_scheme_items').select('scheme, key, label, sort, cefr').order('sort'),
  ]);
  return { languages: unwrap(languages) as never, schemes: unwrap(schemes) as never, items: unwrap(items) as never };
}

export async function listClasses(centreId: string): Promise<ClassRow[]> {
  return unwrap(
    await supabase
      .from('classes')
      .select('*, level:levels(code, name, language, level_key), teacher:profiles!classes_teacher_id_fkey(full_name), enrolments(count)')
      .eq('centre_id', centreId)
      .order('start_date', { ascending: false }),
  ) as unknown as ClassRow[];
}

export async function getClass(id: string): Promise<ClassRow> {
  return unwrap(
    await supabase.from('classes').select('*, level:levels(code, name, language, level_key, price_course, price_book), teacher:profiles!classes_teacher_id_fkey(full_name), enrolments(count)').eq('id', id).single(),
  ) as unknown as ClassRow;
}

export async function listClassStudents(classId: string) {
  return unwrap(
    await supabase.from('enrolments').select('id, status, student:profiles(id, full_name, phone)').eq('class_id', classId).order('created_at'),
  ) as unknown as { id: string; status: string; student: { id: string; full_name: string; phone: string | null } }[];
}

export async function listTeachers(centreId: string) {
  const rows = unwrap(
    await supabase.from('memberships').select('profile:profiles(id, full_name)').eq('centre_id', centreId).eq('role', 'teacher'),
  ) as unknown as { profile: { id: string; full_name: string } }[];
  return rows.map((r) => r.profile).filter(Boolean);
}

export interface NewClass {
  level_id: string;
  name: string;
  room?: string;
  teacher_id?: string;
  start_date: string;
  end_date: string;
  schedule: ScheduleSlot[];
}

export async function createClass(centreId: string, c: NewClass) {
  return unwrap(await supabase.from('classes').insert({ centre_id: centreId, ...c } as never).select('id').single()) as { id: string };
}

const WEEKDAYS: Record<Language, string[]> = {
  fr: ['', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
  en: ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  de: ['', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
};
/** Short weekday (1 = Monday … 7 = Sunday) in the UI language. */
export function weekdayShort(d: number): string {
  return WEEKDAYS[uiLanguage()][d] ?? String(d);
}
export function formatSchedule(s: ScheduleSlot[] | null | undefined): string {
  return (s ?? []).map((x) => `${weekdayShort(x.weekday)} ${x.start}-${x.end}`).join(', ');
}

/** Central prices per level, with how many unfinished cohorts follow them or have their own price. */
export interface LevelPrice {
  id: string;
  language: string;
  level_key: string;
  code: string | null;
  name: string;
  price_course: number;
  price_book: number;
  cohorts_following: number;
  cohorts_own: number;
}
export async function levelPrices(centreId: string): Promise<LevelPrice[]> {
  return unwrap(await supabase.rpc('level_prices', { p_centre: centreId })) as unknown as LevelPrice[];
}
/** Owner: central price of a level. Only new enrolments use it. */
export async function setLevelPrices(levelId: string, course: number, book: number): Promise<LevelPrice> {
  return unwrap(await supabase.rpc('set_level_prices', { p_level: levelId, p_price_course: course, p_price_book: book })) as unknown as LevelPrice;
}
/** Owner: own price of a cohort (null = central price). `kept` = students already enrolled who keep their price. */
export async function setClassPrices(classId: string, course: number | null, book: number | null) {
  return unwrap(
    await supabase.rpc('set_class_prices', { p_class: classId, p_price_course: course as number, p_price_book: book as number }),
  ) as unknown as { price_course: number; price_book: number; own_course: boolean; own_book: boolean; kept: number };
}
