import { screen } from '@testing-library/react-native';
import React from 'react';

import { adminErrorKey, type AdminCentre, commissionError, limitsPatch, type StaffRow } from '@/api/admin';
import { staffActions } from '@/app/(app)/staff';
import { notificationText } from '@/features/common/notificationText';
import { filterCentres, PlatformConsole } from '@/features/platform/PlatformConsole';
import i18n from '@/i18n';
import { renderWithProviders } from './test-utils';

const mockRpc = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => mockRpc(...a) } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, Stack: { Screen: () => null }, useLocalSearchParams: () => ({}) }));
jest.mock('@/auth/AuthProvider', () => ({ useActive: () => ({ centreId: null, role: 'super_admin', profileId: 'p0' }) }));

const centre = (over: Partial<AdminCentre> = {}): AdminCentre => ({
  id: 'c1',
  name: 'Centre Goethe Yaoundé',
  city: 'Yaoundé',
  status: 'active',
  status_reason: null,
  limits: {},
  commission_settings: { app_pass_price: 2500, centre_share: 500 },
  contact: {},
  created_at: '2026-01-01',
  owners: [{ membership_id: 'm1', profile_id: 'p1', name: 'Awa Mbarga', phone: null, email: null, has_account: true }],
  students: 80,
  staff: 4,
  active_classes: 3,
  income_month: 1200000,
  platform_commission_month: 40000,
  active_passes: 20,
  ai_cost_30d: 1.5,
  last_login_at: null,
  ...over,
});

const staff = (over: Partial<StaffRow> = {}): StaffRow => ({
  membership_id: 'm2',
  profile_id: 'p2',
  full_name: 'Jean',
  phone: null,
  email: null,
  role: 'teacher',
  status: 'active',
  has_account: true,
  is_me: false,
  open_classes: 0,
  ...over,
});

describe('platform helpers', () => {
  it('validates commission settings', () => {
    expect(commissionError('2500', '500')).toBeNull();
    expect(commissionError('2500', '3000')).toBe('platform.errors.commission_share');
    expect(commissionError('', '500')).toBe('platform.errors.commission_number');
    expect(commissionError('2500', '-1')).toBe('platform.errors.commission_number');
    expect(commissionError('25.5', '1')).toBe('platform.errors.commission_number');
  });

  it('builds the limits patch (empty = unlimited)', () => {
    expect(limitsPatch({ max_students: '', max_staff: '' })).toEqual({});
    expect(limitsPatch({ max_students: '300', max_staff: ' 12 ', max_classes: '8' })).toEqual({ max_students: 300, max_staff: 12, max_classes: 8 });
    expect(limitsPatch({ max_students: 'abc' })).toBeNull();
  });

  it('maps server errors to translation keys', () => {
    expect(adminErrorKey('a centre needs at least one active owner')).toBe('platform.errors.last_owner');
    expect(adminErrorKey('teacher still has open classes')).toBe('staff.errors.open_classes');
    expect(adminErrorKey('something else')).toBeNull();
  });

  it('filters centres by name, city and owner', () => {
    const rows = [centre(), centre({ id: 'c2', name: 'Centre Douala', city: 'Douala', owners: [] })];
    expect(filterCentres(rows, '')).toHaveLength(2);
    expect(filterCentres(rows, 'douala').map((c) => c.id)).toEqual(['c2']);
    expect(filterCentres(rows, 'mbarga').map((c) => c.id)).toEqual(['c1']);
  });

  it('allows staff actions only where the database allows them', () => {
    expect(staffActions(staff())).toMatchObject({ toggle: true, changeRole: true, remove: true });
    expect(staffActions(staff({ open_classes: 2 }))).toMatchObject({ toggle: true, changeRole: false, remove: false });
    expect(staffActions(staff({ role: 'owner' })).toggle).toBe(false);
    // a co-manager can be suspended or removed where the owner manages owners (outside a network), never switched
    expect(staffActions(staff({ role: 'owner' }), true)).toEqual({ toggle: true, changeRole: false, remove: true, rights: false });
    expect(staffActions(staff({ role: 'front_desk' })).rights).toBe(true);
    expect(staffActions(staff({ role: 'front_desk', is_me: true })).toggle).toBe(false);
  });

  it('renders platform notifications', async () => {
    await i18n.changeLanguage('de');
    const t = i18n.t.bind(i18n);
    expect(notificationText(t, 'platform_message', { title: 'Wartung', body: 'Heute 22 Uhr' })).toBe('Wartung: Heute 22 Uhr');
    expect(notificationText(t, 'staff_invited', { role: 'teacher', centre_name: 'Centre 1' })).toBe('Sie wurden als Lehrkraft bei Centre 1 hinzugefügt');
    await i18n.changeLanguage('fr');
  });
});

describe('PlatformConsole', () => {
  it('lists centres with status and KPIs', async () => {
    mockRpc.mockResolvedValueOnce({ data: [centre(), centre({ id: 'c2', name: 'Centre Douala', status: 'suspended' })], error: null });
    await renderWithProviders(<PlatformConsole />);
    expect(await screen.findByText('Centre Goethe Yaoundé')).toBeTruthy();
    expect(screen.getByText('Centre Douala')).toBeTruthy();
    expect(screen.getByText('Suspendu')).toBeTruthy();
    expect(mockRpc).toHaveBeenCalledWith('admin_centres', {});
  });
});
