import { screen, waitFor } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import React from 'react';
import { View } from 'react-native';

import { Providers, fakeAuth } from './test-utils';

const mockUseAuth = jest.fn();
jest.mock('@/auth/AuthProvider', () => ({
  useAuth: () => mockUseAuth(),
  useActive: () => {
    const a = mockUseAuth();
    return { centreId: a.active?.centre_id, role: a.active?.role, profileId: a.profile?.id, membership: a.active };
  },
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const AppLayout = require('../src/app/(app)/_layout').default;
const Stub = () => <View />;
const routes = {
  _layout: () => (
    <Providers>
      <Slot />
    </Providers>
  ),
  '(app)/_layout': AppLayout,
  '(app)/home': Stub,
  '(app)/students': Stub,
  '(app)/finance': Stub,
  '(app)/classes': Stub,
  '(app)/grading': Stub,
  '(app)/learn': Stub,
  '(app)/exams': Stub,
  '(app)/staff': Stub,
  '(app)/admin': Stub,
  '(app)/more': Stub,
  login: Stub,
};

const cases: [string, string[], string[]][] = [
  // phone width under Jest: Staff stays under "More"
  ['owner', ['home', 'students', 'finance', 'classes', 'exams', 'more'], ['grading', 'learn', 'admin', 'staff']],
  ['front_desk', ['home', 'students', 'finance', 'classes', 'exams', 'more'], ['grading', 'learn', 'admin']],
  ['teacher', ['home', 'classes', 'grading', 'exams', 'more'], ['students', 'finance', 'learn', 'admin']],
  ['student', ['home', 'learn', 'exams', 'more'], ['students', 'finance', 'classes', 'grading', 'admin']],
  ['super_admin', ['home', 'admin', 'exams', 'more'], ['students', 'finance', 'grading', 'learn']],
];

describe('role-based navigation', () => {
  it.each(cases)('%s sees only its tabs', async (role, visible, hidden) => {
    mockUseAuth.mockReturnValue(fakeAuth(role));
    await renderRouter(routes, { initialUrl: '/home' });
    for (const tab of visible) expect(await screen.findByTestId(`tab-${tab}`)).toBeTruthy();
    for (const tab of hidden) expect(screen.queryByTestId(`tab-${tab}`)).toBeNull();
  });

  it('redirects an unauthorized finance link to the student home', async () => {
    mockUseAuth.mockReturnValue(fakeAuth('student'));
    await renderRouter(routes, { initialUrl: '/finance' });
    await waitFor(() => expect(screen).toHavePathname('/home'));
  });

  it('user without membership sees the "no centre" message', async () => {
    mockUseAuth.mockReturnValue(fakeAuth('owner', { memberships: [], active: null }));
    await renderRouter(routes, { initialUrl: '/home' });
    expect(await screen.findByText(/aucun centre/)).toBeTruthy();
  });
});
