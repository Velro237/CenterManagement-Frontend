import i18n from 'i18next';
import { useEffect, useReducer, useState } from 'react';

/** Texts for the people who work in a centre (staff data, contracts, teacher choice, finances): students never load them (P2-14). */
const loaders: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  fr: () => import('./locales/office/fr.json'),
  en: () => import('./locales/office/en.json'),
  de: () => import('./locales/office/de.json'),
};
/** languages that could not be loaded (offline): the app opens anyway, a later start tries again */
const failed = new Set<string>();

function has(lng: string): boolean {
  return !loaders[lng] || failed.has(lng) || i18n.getResource(lng, 'translation', 'teachers.main') != null;
}

/** true once French (the fallback) and the current language are there. Not `needed`: true at once, nothing loads. */
export function useOfficeStrings(needed: boolean): boolean {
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
    const missing = [...new Set(['fr', lng])].filter((l) => !has(l));
    void Promise.all(
      missing.map((l) =>
        loaders[l]().then(
          (m) => void i18n.addResourceBundle(l, 'translation', m.default, true, false),
          () => void failed.add(l),
        ),
      ),
    ).then(() => { if (alive) rerender(); });
    return () => { alive = false; };
  }, [lng, ready]);
  return ready;
}
