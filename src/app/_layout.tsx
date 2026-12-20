import '@/i18n';

import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import React, { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { Loading } from '@/components/ui';
import { LanguageMenu } from '@/features/common/LanguagePicker';
import { OfflineBanner } from '@/features/common/OfflineBanner';
import { AccountMenu } from '@/features/profile/AccountMenu';
import { SideNav, WIDE_MIN } from '@/navigation/SideNav';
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

/** Routes a signed-out visitor may open (login, sign-up without a centre, public certificate check, password link from an invitation, entry redirect). */
const PUBLIC_ROUTES = new Set(['login', 'verify', 'set-password', 'register']);

/**
 * Nothing renders before the session and the user's context are known: screens outside the tab group
 * (opened from a link, a notification or a page reload) would otherwise run with no role or no session.
 */
function HeaderAccount() {
  return (
    <View style={styles.headerRight}>
      <LanguageMenu />
      <AccountMenu />
    </View>
  );
}

function AuthGate() {
  const { ready, session, active } = useAuth();
  const { width } = useWindowDimensions();
  const segments = useSegments() as string[];
  const first = segments[0];
  // the password page signs in from its link: it must stay mounted while the new user's context loads
  if (!ready && first !== 'set-password') return <Loading />;
  if (!session && first !== undefined && !PUBLIC_ROUTES.has(first)) return <Redirect href="/login" />;
  // a login made with a start password: the person chooses their own password before anything else
  if (session?.user.user_metadata?.must_change_password === true && first !== 'set-password') return <Redirect href="/set-password" />;
  const signedInScreen = !!session && !!active && first !== undefined && !PUBLIC_ROUTES.has(first);
  const stack = <Stack screenOptions={{ headerShown: false, headerRight: signedInScreen ? () => <HeaderAccount /> : undefined }} />;
  // wide screen, screen outside the tabs (they bring their own side bar): keep the side bar on the left.
  // Same tree either way, so the navigator is never remounted when the side bar comes and goes.
  const side = signedInScreen && first !== '(app)' && width >= WIDE_MIN;
  return (
    <View style={styles.row}>
      {side ? <SideNav /> : null}
      <View style={styles.flex}>{stack}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row' },
  flex: { flex: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10, marginRight: 16 },
});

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
