import type { TFunction } from 'i18next';

/** Language codes of the platform catalogue (names are translated in i18n `languages.*`). */
export const LANGUAGE_CODES = ['de', 'en', 'fr', 'zh', 'es', 'it', 'pt', 'ar', 'ru', 'ja', 'ko'] as const;

export interface LevelLike {
  code?: string | null;
  level_key?: string | null;
  language?: string | null;
}

/** Level key with a CEFR fallback for rows loaded before E2 (or partial selects). */
export function levelKey(l: LevelLike | null | undefined): string {
  return l?.level_key ?? l?.code ?? '';
}

/**
 * Display label: German levels keep the short form ("A1"); other languages are prefixed
 * with the language name ("Anglais B1", "Chinois HSK3"). Same rule as app.level_label in the DB.
 */
export function levelLabel(t: TFunction, l: LevelLike | null | undefined): string {
  if (!l) return '';
  const key = levelKey(l);
  if (!l.language || l.language === 'de') return key;
  return `${t(`languages.${l.language}`, { defaultValue: l.language.toUpperCase() })} ${key}`;
}

/** Distinct languages of a set of levels, German first. */
export function languagesOf(levels: LevelLike[]): string[] {
  const set = new Set(levels.map((l) => l.language ?? 'de'));
  return [...set].sort((a, b) => (a === 'de' ? -1 : b === 'de' ? 1 : a.localeCompare(b)));
}
