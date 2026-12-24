import i18n from 'i18next';
import { useEffect, useReducer, useState } from 'react';

/** Texts of the platform back office: only the platform team needs them, so they stay out of the start bundle (P2-14). */
const loaders: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  fr: () => import('./locales/platform/fr.json'),
  en: () => import('./locales/platform/en.json'),
  de: () => import('./locales/platform/de.json'),
};

function has(lng: string): boolean {
  return !loaders[lng] || i18n.getResource(lng, 'translation', 'team.title') != null;
}

/** true once the texts are there: French (the fallback) and the current language. Not `needed`: true at once, nothing loads. */
export function usePlatformStrings(needed: boolean): boolean {
  const [lng, setLng] = useState(i18n.language);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const ready = !needed || (has('fr') && has(lng));
  useEffect(() => {
    i18n.on('languageChanged', setLng);
    return () => i18n.off('languageChanged', setLng);
  }, []);
  useEffect(() => {
    if (ready) return;
    let alive = true;
    const done = () => { if (alive) rerender(); };
    const missing = [...new Set(['fr', lng])].filter((l) => !has(l));
    Promise.all(missing.map(async (l) => i18n.addResourceBundle(l, 'translation', (await loaders[l]()).default, true, false))).then(done, done);
    return () => { alive = false; };
  }, [lng, ready]);
  return ready;
}
