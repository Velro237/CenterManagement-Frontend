import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export interface CentreLanguage {
  code: string;
  names: Record<string, string>;
  native_name: string;
  default_scheme: string;
}

/** Languages the centre teaches, in the centre's order (set by the platform). */
export async function centreLanguages(centreId: string): Promise<CentreLanguage[]> {
  return unwrap(await supabase.rpc('centre_languages', { p_centre: centreId })) as unknown as CentreLanguage[];
}

export interface StudyLevel {
  level_id: string;
  language: string;
  level_key: string;
  code: string | null;
  label: string;
  source: 'class' | 'waitlist' | 'self';
}
export interface Study {
  centre_languages: string[];
  levels: StudyLevel[];
}

/** What a student learns: levels of their active classes, else of their waiting-list entries. */
export async function myStudy(centreId: string, studentId?: string): Promise<Study> {
  return unwrap(await supabase.rpc('my_study', { p_centre: centreId, p_student: studentId })) as unknown as Study;
}

/** Languages and CEFR levels the student app shows; null = no restriction (nothing known yet). */
export function studyScope(s: Study | null | undefined): { languages: string[]; levelsByLanguage: Record<string, string[]> } | null {
  if (!s) return null;
  if (!s.levels.length) return s.centre_languages.length ? { languages: s.centre_languages, levelsByLanguage: {} } : null;
  const levelsByLanguage: Record<string, string[]> = {};
  for (const l of s.levels) {
    const k = l.code ?? l.level_key;
    levelsByLanguage[l.language] = [...new Set([...(levelsByLanguage[l.language] ?? []), k])];
  }
  return { languages: Object.keys(levelsByLanguage), levelsByLanguage };
}
