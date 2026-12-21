import i18n from 'i18next';
import { useEffect, useReducer, useState } from 'react';

/**
 * Texts of the student file and the optional registration details (sfile.*, sdetails.*) are loaded on demand,
 * like the solo texts: only staff opening a student need them, and the start bundle stays small (P2-14).
 */
const loaders: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  fr: () => import('./locales/student/fr.json'),
  en: () => import('./locales/student/en.json'),
  de: () => import('./locales/student/de.json'),
};

function has(lng: string): boolean {
  return !loaders[lng] || i18n.getResource(lng, 'translation', 'sfile.tab.overview') != null;
}

/** French (the fallback) and the given language. */
export async function loadStudentStrings(lng: string = i18n.language): Promise<void> {
  const missing = [...new Set(['fr', lng])].filter((language) => !has(language));
  const bundles = await Promise.all(missing.map((language) => loaders[language]()));
  missing.forEach((language, index) => {
    i18n.addResourceBundle(language, 'translation', bundles[index].default, true, false);
  });
}

/** true once the texts of the current language are there. */
export function useStudentStrings(): boolean {
  const [lng, setLng] = useState(i18n.language);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const ready = has('fr') && has(lng);
  useEffect(() => {
    const onChange = (l: string) => setLng(l);
    i18n.on('languageChanged', onChange);
    return () => i18n.off('languageChanged', onChange);
  }, []);
  useEffect(() => {
    if (ready) return;
    let alive = true;
    const done = () => {
      if (alive) rerender();
    };
    loadStudentStrings(lng).then(done, done);
    return () => {
      alive = false;
    };
  }, [lng, ready]);
  return ready;
}
