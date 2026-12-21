import fs from 'fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { formatSchedule, weekdayShort } from '@/api/classes';
import { chooseLanguage, LanguageMenu } from '@/features/common/LanguagePicker';
import i18n, { deviceLanguage, LANGUAGE_KEY, PENDING_LANGUAGE_KEY, restoreLanguage, setLanguage, uiLanguage } from '@/i18n';
import { renderWithProviders } from './test-utils';

const mockRpc = jest.fn(async () => ({ data: null, error: null }));
const mockUpdateUser = jest.fn(async () => ({ data: {}, error: null }));
jest.mock('@/lib/supabase', () => ({
  supabase: { rpc: (...a: unknown[]) => mockRpc(...(a as [])), auth: { updateUser: (...a: unknown[]) => mockUpdateUser(...(a as [])) } },
}));

const flat = (o: Record<string, unknown>, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`]));

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('fr');
  });
  await AsyncStorage.clear();
  mockRpc.mockClear();
  mockUpdateUser.mockClear();
});

test('FR, EN and DE have exactly the same keys', () => {
  // read from disk: the loaded objects also receive the on-demand texts (sign-up without a centre)
  const read = (f: string) => JSON.parse(fs.readFileSync(`${__dirname}/../src/i18n/locales/${f}`, 'utf8'));
  for (const dir of ['', 'solo/', 'student/']) {
    const fr = flat(read(`${dir}fr.json`)).sort();
    expect(flat(read(`${dir}en.json`)).sort()).toEqual(fr);
    expect(flat(read(`${dir}de.json`)).sort()).toEqual(fr);
  }
});

test('device language is the start language (French under Jest)', () => {
  expect(deviceLanguage()).toBe('fr');
  expect(uiLanguage()).toBe('fr');
});

test('a chosen language is remembered on the device and restored at start', async () => {
  await act(async () => setLanguage('de'));
  expect(await AsyncStorage.getItem(LANGUAGE_KEY)).toBe('de');
  await act(async () => {
    await i18n.changeLanguage('fr');
    await restoreLanguage();
  });
  expect(uiLanguage()).toBe('de');
  // unknown languages fall back to French
  await act(async () => setLanguage('es'));
  expect(uiLanguage()).toBe('fr');
});

test('signed out: the choice waits for the next sign-in; signed in: saved on the profile and login metadata', async () => {
  await act(async () => chooseLanguage('en', false));
  expect(await AsyncStorage.getItem(PENDING_LANGUAGE_KEY)).toBe('en');
  expect(mockRpc).not.toHaveBeenCalled();
  await act(async () => chooseLanguage('de', true));
  expect(mockRpc).toHaveBeenCalledWith('update_my_profile', { p_language: 'de' });
  expect(mockUpdateUser).toHaveBeenCalledWith({ data: { language: 'de' } });
});

test('header menu shows the current language and the whole UI follows a change', async () => {
  await renderWithProviders(<LanguageMenu />);
  expect(screen.getByTestId('lang-menu')).toHaveTextContent(/FR/);
  await act(async () => chooseLanguage('de', true));
  await waitFor(() => expect(screen.getByTestId('lang-menu')).toHaveTextContent(/DE/));
  expect(i18n.t('auth.sign_out')).toBe(require('@/i18n/locales/de.json').auth.sign_out);
});

test('weekdays follow the UI language', async () => {
  expect(formatSchedule([{ weekday: 1, start: '08:00', end: '10:00' }])).toBe('Lun 08:00-10:00');
  await act(async () => setLanguage('de'));
  expect(weekdayShort(3)).toBe('Mi');
  await act(async () => setLanguage('en'));
  expect(weekdayShort(7)).toBe('Sun');
});
