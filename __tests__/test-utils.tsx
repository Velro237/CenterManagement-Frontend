import { render, type RenderOptions } from '@testing-library/react-native';
import React from 'react';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/i18n';
import { theme } from '@/theme';

const metrics = { frame: { x: 0, y: 0, width: 400, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <PaperProvider theme={theme}>{children}</PaperProvider>
    </SafeAreaProvider>
  );
}

export function renderWithProviders(ui: React.ReactElement, options?: RenderOptions) {
  return render(ui, { wrapper: Providers, ...options });
}

export function fakeAuth(role: string | null, extra: Record<string, unknown> = {}) {
  const membership = role ? { id: 'm1', role, centre_id: 'c1', centre_name: 'Centre Test', centre_city: 'Yaoundé', status: 'active' } : null;
  return {
    ready: true,
    session: role ? { access_token: 'x' } : null,
    profile: role ? { id: 'p1', user_id: 'u1', full_name: 'Test User', phone: null, email: 't@x.cm', language: 'fr', date_of_birth: null } : null,
    memberships: membership ? [membership] : [],
    active: membership,
    setActive: jest.fn(),
    refresh: jest.fn(),
    signOut: jest.fn(),
    ...extra,
  };
}
