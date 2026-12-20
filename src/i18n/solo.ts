import i18n from 'i18next';
import { useEffect, useReducer, useState } from 'react';

/**
 * Texts of the sign-up without a centre (registration, learner profile, online home) are loaded on demand:
 * most people use the app through a centre and never need them, and the start bundle stays small (P2-14).
 */
const loaders: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  fr: () => import('./locales/solo/fr.json'),
  en: () => import('./locales/solo/en.json'),
  de: () => import('./locales/solo/de.json'),
};

function has(lng: string): boolean {
  return !loaders[lng] || i18n.getResource(lng, 'translation', 'solo.register_title') != null;
}

/** French (the fallback) and the given language. */
export async function loadSoloStrings(lng: string): Promise<void> {
  for (const l of [...new Set(['fr', lng])]) {
    if (has(l)) continue;
    const m = await loaders[l]();
    i18n.addResourceBundle(l, 'translation', { solo: m.default }, true, false);
  }
}

/** true once the texts of the current language are there. */
export function useSoloStrings(): boolean {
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
    loadSoloStrings(lng).then(done, done);
    return () => {
      alive = false;
    };
  }, [lng, ready]);
  return ready;
}
