import '@/i18n';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/auth/AuthProvider';
import { OfflineBanner } from '@/features/common/OfflineBanner';
import { offlineQueue, useOfflineSync } from '@/lib/offline';
import { theme } from '@/theme';

function OfflineSync() {
  const jobs = useOfflineSync();
  return <OfflineBanner jobs={jobs} onRetry={() => void offlineQueue.flush()} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }} />
          <OfflineSync />
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
