import '@/i18n';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import React, { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/auth/AuthProvider';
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

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }} />
          <OfflineSync />
          <PushRegistrar />
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
