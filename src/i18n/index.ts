import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import i18n, { changeLanguage, type BackendModule } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE } from '@/config';
import fr from './locales/fr.json';

export const LANGUAGES = ['fr', 'en', 'de'] as const;
export type Language = (typeof LANGUAGES)[number];
export const LANGUAGE_NAMES: Record<Language, string> = { fr: 'Français', en: 'English', de: 'Deutsch' };

/** Last language chosen on this device (works before sign-in; the profile language wins once signed in). */
export const LANGUAGE_KEY = 'cm.language';
/** Set when the person picks a language while signed out: written to their profile at the next sign-in. */
export const PENDING_LANGUAGE_KEY = 'cm.language.pending';

export function isLanguage(v: unknown): v is Language {
  return typeof v === 'string' && (LANGUAGES as readonly string[]).includes(v);
}

/** Device language if the app speaks it (fr / en / de), otherwise French. */
export function deviceLanguage(): Language {
  try {
    for (const l of getLocales()) {
      const code = (l.languageCode ?? l.languageTag ?? '').slice(0, 2).toLowerCase();
      if (isLanguage(code)) return code;
    }
  } catch {
    // no locale information (e.g. some test environments)
  }
  return DEFAULT_LANGUAGE;
}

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
      lng: deviceLanguage(),
      fallbackLng: 'fr',
      interpolation: { escapeValue: false },
      returnNull: false,
    });
}

/** Current UI language (fr / en / de): sent to the server for PDFs and e-mails. */
export function uiLanguage(): Language {
  const l = (i18n.language ?? '').slice(0, 2);
  return isLanguage(l) ? l : DEFAULT_LANGUAGE;
}

/** Switch the UI language and remember it on this device. */
export function setLanguage(lang: string) {
  const l = isLanguage(lang) ? lang : DEFAULT_LANGUAGE;
  if (i18n.language !== l) void changeLanguage(l);
  void AsyncStorage.setItem(LANGUAGE_KEY, l).catch(() => undefined);
}

/** At start-up: the language last chosen on this device (before the profile is known). */
export async function restoreLanguage(): Promise<void> {
  const stored = await AsyncStorage.getItem(LANGUAGE_KEY).catch(() => null);
  if (isLanguage(stored) && i18n.language !== stored) await changeLanguage(stored);
}

export default i18n;
