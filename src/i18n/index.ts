import i18n, { changeLanguage, type BackendModule } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE } from '@/config';
import fr from './locales/fr.json';

export const LANGUAGES = ['fr', 'en', 'de'] as const;
export type Language = (typeof LANGUAGES)[number];

/**
 * Only French (default and fallback) is in the main bundle. English and German are loaded on demand
 * (separate web chunks), which keeps the first download small on low-end Android phones (P2-14).
 */
const loaders: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  en: () => import('./locales/en.json'),
  de: () => import('./locales/de.json'),
};

const lazyBackend: BackendModule = {
  type: 'backend',
  init() {},
  read(lng, _ns, callback) {
    const load = loaders[lng];
    if (!load) return callback(null, {});
    load().then(
      (m) => callback(null, m.default),
      (e: Error) => callback(e, false),
    );
  },
};

if (!i18n.isInitialized) {
  // eslint-disable-next-line import/no-named-as-default-member
  i18n
    .use(lazyBackend)
    .use(initReactI18next)
    .init({
      resources: { fr: { translation: fr } },
      partialBundledLanguages: true,
      lng: DEFAULT_LANGUAGE,
      fallbackLng: 'fr',
      interpolation: { escapeValue: false },
      returnNull: false,
    });
}

export function setLanguage(lang: string) {
  const l = (LANGUAGES as readonly string[]).includes(lang) ? lang : DEFAULT_LANGUAGE;
  if (i18n.language !== l) void changeLanguage(l);
}

export default i18n;
