import i18n, { changeLanguage } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE } from '@/config';
import de from './locales/de.json';
import en from './locales/en.json';
import fr from './locales/fr.json';

export const LANGUAGES = ['fr', 'en', 'de'] as const;
export type Language = (typeof LANGUAGES)[number];

export const resources = { fr: { translation: fr }, en: { translation: en }, de: { translation: de } };

if (!i18n.isInitialized) {
  // eslint-disable-next-line import/no-named-as-default-member
  i18n.use(initReactI18next).init({
    resources,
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
