import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { changeMyPassword, profilePatch } from '@/api/profile';
import { errorKey } from '@/lib/errors';
import { AccountMenu, SidebarAccount } from '@/features/profile/AccountMenu';
import ProfileScreen from '@/app/profile';
import { fakeAuth, renderWithProviders } from './test-utils';

const mockRpc = jest.fn();
const mockSignIn = jest.fn();
const mockUpdateUser = jest.fn();
jest.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...a: unknown[]) => mockRpc(...a),
    auth: { signInWithPassword: (...a: unknown[]) => mockSignIn(...a), updateUser: (...a: unknown[]) => mockUpdateUser(...a) },
  },
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a) },
  Stack: { Screen: () => null },
}));
const mockUseAuth = jest.fn();
jest.mock('@/auth/AuthProvider', () => ({ useAuth: () => mockUseAuth() }));

const auth = (extra: Record<string, unknown> = {}) =>
  fakeAuth('owner', { session: { access_token: 'x', user: { email: 'owner1@demo.cm', phone: '' } }, ...extra });

beforeEach(() => {
  jest.clearAllMocks();
  mockUpdateUser.mockResolvedValue({ data: {}, error: null });
});

test('profilePatch sends only what changed; an emptied phone is sent as empty', () => {
  const saved = { full_name: 'Test User', phone: '+237699000001', email: 't@x.cm' };
  expect(profilePatch(saved, { full_name: ' Test User ', phone: '+237699000001', email: 'T@X.cm' })).toEqual({});
  expect(profilePatch(saved, { full_name: 'Neu', phone: '', email: 'n@x.cm' })).toEqual({ full_name: 'Neu', phone: '', email: 'n@x.cm' });
});

test('"contact in use" has its own message', () => {
  expect(errorKey('contact in use')).toBe('errors.contact_in_use');
});

// the open menu (Paper measures its anchor) is covered by e2e/m37-profile.spec.ts
test('avatar button in the header', async () => {
  mockUseAuth.mockReturnValue(auth());
  await renderWithProviders(<AccountMenu />);
  expect(screen.getByTestId('account-menu')).toHaveTextContent('TU');
});

test('side bar: profile link and sign out', async () => {
  const a = auth();
  mockUseAuth.mockReturnValue(a);
  await renderWithProviders(<SidebarAccount />);
  await fireEvent.press(screen.getByTestId('sidebar-profile'));
  expect(mockPush).toHaveBeenCalledWith('/profile');
  await fireEvent.press(screen.getByTestId('sidebar-sign-out'));
  expect(a.signOut).toHaveBeenCalled();
});

test('profile: shows the login and saves the changed details', async () => {
  const a = auth();
  mockUseAuth.mockReturnValue(a);
  mockRpc.mockResolvedValue({ data: { full_name: 'Neuer Name', phone: '+237699550011', email: 't@x.cm' }, error: null });
  await renderWithProviders(<ProfileScreen />);
  expect(screen.getByText(/owner1@demo\.cm/)).toBeTruthy();
  await fireEvent.changeText(screen.getByTestId('profile-name'), 'Neuer Name');
  await fireEvent.changeText(screen.getByTestId('profile-phone'), '699550011');
  await fireEvent.press(screen.getByTestId('profile-save'));
  await waitFor(() => expect(screen.getByTestId('profile-saved')).toBeTruthy());
  expect(mockRpc).toHaveBeenCalledWith('update_my_profile', { p_full_name: 'Neuer Name', p_phone: '699550011', p_email: undefined, p_language: undefined });
  expect(a.refresh).toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId('profile-sign-out'));
  expect(a.signOut).toHaveBeenCalled();
});

test('profile: server refusal is shown in the UI language', async () => {
  mockUseAuth.mockReturnValue(auth());
  mockRpc.mockResolvedValue({ data: null, error: { message: 'contact in use' } });
  await renderWithProviders(<ProfileScreen />);
  await fireEvent.changeText(screen.getByTestId('profile-email'), 'autre@x.cm');
  await fireEvent.press(screen.getByTestId('profile-save'));
  expect(await screen.findByText(/appartient déjà à une autre personne/)).toBeTruthy();
});

test('password change checks the current password first', async () => {
  mockSignIn.mockResolvedValueOnce({ data: null, error: { message: 'Invalid login credentials' } });
  await expect(changeMyPassword('owner1@demo.cm', 'falsch', 'neues-passwort')).rejects.toThrow('wrong_password');
  expect(mockUpdateUser).not.toHaveBeenCalled();
  mockSignIn.mockResolvedValueOnce({ data: {}, error: null });
  await changeMyPassword('owner1@demo.cm', 'richtig', 'neues-passwort');
  expect(mockSignIn).toHaveBeenLastCalledWith({ email: 'owner1@demo.cm', password: 'richtig' });
  expect(mockUpdateUser).toHaveBeenCalledWith({ password: 'neues-passwort', data: { must_change_password: false } });
});

test('profile: wrong current password is reported', async () => {
  mockUseAuth.mockReturnValue(auth());
  mockSignIn.mockResolvedValue({ data: null, error: { message: 'Invalid login credentials' } });
  await renderWithProviders(<ProfileScreen />);
  await fireEvent.changeText(screen.getByTestId('profile-current-password'), 'falsch');
  await fireEvent.changeText(screen.getByTestId('profile-new-password'), 'neues-passwort');
  await fireEvent.changeText(screen.getByTestId('profile-new-password-2'), 'neues-passwort');
  await fireEvent.press(screen.getByTestId('profile-password-save'));
  expect(await screen.findByTestId('profile-password-error')).toBeTruthy();
  expect(screen.getByText('Le mot de passe actuel est incorrect.')).toBeTruthy();
});
