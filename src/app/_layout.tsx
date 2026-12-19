import '@/i18n';

import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import React, { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { Loading } from '@/components/ui';
import { OfflineBanner } from '@/features/common/OfflineBanner';
import { offlineQueue, useOfflineSync } from '@/lib/offline';
import { registerForPush } from '@/lib/push';
import { theme } from '@/theme';

function OfflineSync() {
  const jobs = useOfflineSync();
  return <OfflineBanner jobs={jobs} onRetry={() => void offlineQueue.flush()} />;
}

/** Registers the device for push once per signed-in user (asks for permission the first time). */
function PushRegistrar() {
  const { profile } = useAuth();
  const id = profile?.id;
  useEffect(() => {
    if (id) void registerForPush(true);
  }, [id]);
  return null;
}

/** Routes a signed-out visitor may open (login, public certificate check, entry redirect). */
const PUBLIC_ROUTES = new Set(['login', 'verify']);

/**
 * Nothing renders before the session and the user's context are known: screens outside the tab group
 * (opened from a link, a notification or a page reload) would otherwise run with no role or no session.
 */
function AuthGate() {
  const { ready, session } = useAuth();
  const segments = useSegments() as string[];
  if (!ready) return <Loading />;
  const first = segments[0];
  if (!session && first !== undefined && !PUBLIC_ROUTES.has(first)) return <Redirect href="/login" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <StatusBar style="dark" />
          <AuthGate />
          <OfflineSync />
          <PushRegistrar />
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
