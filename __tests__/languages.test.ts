import * as Speech from 'expo-speech';

import { providerLevels, providersFor } from '@/api/exams';
import { studyScope, type Study } from '@/api/languages';
import { phraseText, phraseTranslation } from '@/api/learning';
import { inScope } from '@/features/exams/ExamCalendar';
import i18n from '@/i18n';
import { languagesOf, levelKey, levelLabel } from '@/lib/levels';
import { speak, speechLocale } from '@/lib/speech';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));

describe('level labels per language', () => {
  const t = i18n.t.bind(i18n);
  it('keeps German levels short and prefixes other languages', async () => {
    await i18n.changeLanguage('fr');
    expect(levelLabel(t, { code: 'A1', language: 'de', level_key: 'A1' })).toBe('A1');
    expect(levelLabel(t, { code: 'B1', language: 'en', level_key: 'B1' })).toBe('Anglais B1');
    expect(levelLabel(t, { code: null, language: 'zh', level_key: 'HSK3' })).toBe('Chinois HSK3');
    expect(levelLabel(t, { code: 'A2' })).toBe('A2');
    expect(levelLabel(t, null)).toBe('');
    await i18n.changeLanguage('de');
    expect(levelLabel(t, { language: 'en', level_key: 'Kids 1' })).toBe('Englisch Kids 1');
    await i18n.changeLanguage('fr');
  });
  it('falls back to the CEFR code and lists languages German first', () => {
    expect(levelKey({ code: 'B2' })).toBe('B2');
    expect(languagesOf([{ language: 'zh' }, { language: 'de' }, { language: 'en' }, { language: 'zh' }])).toEqual(['de', 'en', 'zh']);
  });
});

describe('exam providers per language', () => {
  it('filters providers by language and keeps multi-language providers', () => {
    expect(providersFor('zh')).toEqual(['ecl', 'hsk']);
    expect(providersFor('en')).toEqual(expect.arrayContaining(['ielts', 'toefl', 'cambridge', 'ecl']));
    expect(providersFor(null).length).toBeGreaterThan(15);
  });
  it('offers the scale of the exam', () => {
    expect(providerLevels('hsk')).toEqual(['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6']);
    expect(providerLevels('jlpt')[0]).toBe('N5');
    expect(providerLevels('goethe')).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  });
});

describe('course language in lessons and speech', () => {
  it('reads German and English phrases and picks the right translation', () => {
    const de = { de: 'Guten Tag', fr: 'Bonjour', en: 'Good day' };
    const en = { text: 'Nice to meet you', fr: 'Enchanté', de: 'Freut mich' };
    expect(phraseText(de)).toBe('Guten Tag');
    expect(phraseText(en)).toBe('Nice to meet you');
    expect(phraseTranslation(de, 'fr', 'de')).toBe('Bonjour');
    expect(phraseTranslation(de, 'de', 'de')).toBeUndefined();
    expect(phraseTranslation(en, 'de', 'en')).toBe('Freut mich');
    expect(phraseTranslation(en, 'en', 'en')).toBeUndefined();
    expect(phraseTranslation({ text: 'Hi', fr: 'Salut' }, 'de', 'en')).toBe('Salut');
  });

  it('speaks in the course language', () => {
    expect(speechLocale('en')).toBe('en-GB');
    expect(speechLocale(undefined)).toBe('de-DE');
    expect(speechLocale('xx')).toBe('de-DE');
    speak('Hello', 'en');
    expect(Speech.speak).toHaveBeenLastCalledWith('Hello', expect.objectContaining({ language: 'en-GB' }));
  });
});

describe('what a student sees (centre languages, own levels)', () => {
  const study = (levels: Partial<Study['levels'][number]>[], centre = ['de', 'en']): Study => ({
    centre_languages: centre,
    levels: levels.map((l) => ({ level_id: 'x', level_key: l.code ?? 'A1', code: null, label: '', source: 'class', language: 'de', ...l })),
  });
  it('limits to the levels of the classes or the waiting list', () => {
    expect(studyScope(study([{ language: 'de', code: 'B2' }]))).toEqual({ languages: ['de'], levelsByLanguage: { de: ['B2'] } });
    expect(studyScope(study([{ language: 'de', code: 'B2' }, { language: 'en', code: 'A1', source: 'waitlist' }]))?.languages).toEqual(['de', 'en']);
  });
  it('falls back to the centre languages when nothing is known, and to no limit without data', () => {
    expect(studyScope(study([], ['en']))).toEqual({ languages: ['en'], levelsByLanguage: {} });
    expect(studyScope(null)).toBeNull();
  });
  it('keeps only exam sessions of the student scope', () => {
    const scope = { languages: ['de'], levelsByLanguage: { de: ['B2'] } };
    expect(inScope({ language: 'de', level: 'B2', level_key: 'B2' }, scope)).toBe(true);
    expect(inScope({ language: 'de', level: 'A1', level_key: 'A1' }, scope)).toBe(false);
    expect(inScope({ language: 'en', level: 'B2', level_key: 'B2' }, scope)).toBe(false);
    expect(inScope({ language: 'en', level: 'B2', level_key: 'B2' }, null)).toBe(true);
    expect(inScope({ language: 'de', level: 'C1', level_key: 'C1' }, { languages: ['de'], levelsByLanguage: {} })).toBe(true);
  });
});
