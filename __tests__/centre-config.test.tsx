import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { configPatch, groupCatalogue, invalidSetting, moduleErrorKey, saveCentreConfig, type SettingDef, valueText } from '@/api/centreConfig';
import SettingsScreen from '@/app/settings';
import { tabsForRole } from '@/navigation/roles';
import { renderWithProviders } from './test-utils';

const mockDefs: SettingDef[] = [
  { group: 'courses', key: 'intake', type: 'enum', options: ['fixed', 'rolling'], default: 'fixed' },
  { group: 'courses', key: 'use_rooms', type: 'bool', default: false },
  { group: 'curriculum', key: 'units_per_level', type: 'int', min: 1, max: 200, default: 12 },
  { group: 'curriculum', key: 'textbook', type: 'text', default: null },
  { group: 'communication', key: 'channels', type: 'multi', options: ['inapp', 'whatsapp', 'sms'], default: ['inapp', 'whatsapp'] },
];

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() }, Stack: { Screen: () => null }, useLocalSearchParams: () => ({}) }));
const mockRefresh = jest.fn(async () => undefined);
jest.mock('@/auth/AuthProvider', () => ({
  useActive: () => ({ centreId: 'c1', role: 'owner', profileId: 'p1' }),
  useAuth: () => ({ refresh: mockRefresh }),
}));
jest.mock('@/api/centreConfig', () => ({
  ...jest.requireActual('@/api/centreConfig'),
  getCatalogue: jest.fn(async () => mockDefs),
  getCentreConfig: jest.fn(async () => ({
    config: { intake: 'fixed', use_rooms: false, units_per_level: 12, textbook: null, channels: ['inapp', 'whatsapp'] },
    modules: { front_desk_payments: true, homework: true, student_app: true, teacher_tools: true, materials_pack: true },
    materials_model: 'student_pays',
    wholesale_price: 2000,
  })),
  saveCentreConfig: jest.fn(async (_c: string, patch: Record<string, unknown>, preview: boolean) => ({
    changes: Object.entries(patch).map(([key, to]) => ({ key, from: key === 'intake' ? 'fixed' : null, to })),
    config: {},
    applied: !preview,
  })),
}));

const t = ((k: string) => k) as never;

describe('settings helpers', () => {
  it('groups in the fixed order and drops empty groups', () => {
    expect(groupCatalogue(mockDefs).map((g) => g.group)).toEqual(['courses', 'curriculum', 'communication']);
  });
  it('patch holds only real changes', () => {
    const cur = { intake: 'fixed', channels: ['inapp', 'whatsapp'], textbook: null };
    expect(configPatch(cur, { ...cur, channels: ['inapp', 'whatsapp'] })).toEqual({});
    expect(configPatch(cur, { ...cur, intake: 'rolling', textbook: 'Schritte' })).toEqual({ intake: 'rolling', textbook: 'Schritte' });
  });
  it('checks values like the server', () => {
    expect(invalidSetting(mockDefs, { intake: 'rolling', units_per_level: 20, channels: ['sms'], textbook: null })).toBeNull();
    expect(invalidSetting(mockDefs, { intake: 'weekly' })).toBe('intake');
    expect(invalidSetting(mockDefs, { units_per_level: 0 })).toBe('units_per_level');
    expect(invalidSetting(mockDefs, { units_per_level: 'x' as never })).toBe('units_per_level');
    expect(invalidSetting(mockDefs, { channels: ['fax'] })).toBe('channels');
    expect(invalidSetting(mockDefs, { colour: 'red' })).toBe('colour');
  });
  it('shows values in words', () => {
    expect(valueText(t, mockDefs[0], 'rolling')).toBe('settings.opt.intake.rolling');
    expect(valueText(t, mockDefs[1], true)).toBe('common.yes');
    expect(valueText(t, mockDefs[3], null)).toBe('settings.value_none');
    expect(valueText(t, mockDefs[4], ['inapp', 'sms'])).toBe('settings.opt.channels.inapp, settings.opt.channels.sms');
  });
  it('maps module_disabled errors', () => {
    expect(moduleErrorKey('module_disabled: homework')).toBe('modules.disabled_error.homework');
    expect(moduleErrorKey('other')).toBeNull();
  });
  it('a switched-off student app hides the Learn tab', () => {
    expect(tabsForRole('student', ['student_app'])).toContain('learn');
    expect(tabsForRole('student', ['homework'])).not.toContain('learn');
    expect(tabsForRole('student', null)).toContain('learn');
  });
});

describe('settings screen', () => {
  it('previews first, then applies forward only', async () => {
    await renderWithProviders(<SettingsScreen />);
    await waitFor(() => expect(screen.getByTestId('settings-group-courses')).toBeTruthy());
    expect(screen.getByTestId('module-homework')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('setting-intake-rolling'));
    await fireEvent.press(screen.getByTestId('settings-preview'));
    await waitFor(() => expect(screen.getByTestId('preview-intake')).toBeTruthy());
    expect(saveCentreConfig).toHaveBeenLastCalledWith('c1', { intake: 'rolling' }, true);
    await fireEvent.press(screen.getByTestId('settings-apply'));
    await waitFor(() => expect(saveCentreConfig).toHaveBeenLastCalledWith('c1', { intake: 'rolling' }, false));
    expect(mockRefresh).toHaveBeenCalled();
  });
});
