import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Redirect, router, Tabs, useSegments } from 'expo-router';
import { BottomTabBar } from 'expo-router/js-tabs';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Button, IconButton, Text, useTheme } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';
import { EmptyState, GradientBox, Loading, Screen } from '@/components/ui';
import { LanguageMenu } from '@/features/common/LanguagePicker';
import { RoleSwitcher } from '@/features/common/RoleSwitcher';
import { AccountMenu, SidebarAccount } from '@/features/profile/AccountMenu';
import { APP_NAME } from '@/config';
import { ALL_TABS, isPlatformRole, TAB_ICONS, tabLabelKey, tabsForRole } from '@/navigation/roles';
import { WIDE_MIN } from '@/navigation/SideNav';
import { palette } from '@/theme';

// only the platform team needs it
const PlatformNav = React.lazy(() => import('@/navigation/PlatformNav').then((m) => ({ default: m.PlatformNav })));

export default function AppLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const segments: string[] = useSegments();
  const { width } = useWindowDimensions();
  const { ready, session, active, memberships, signOut } = useAuth();

  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/login" />;
  if (memberships.length === 0 || !active) {
    return (
      <Screen>
        <EmptyState
          title={t('auth.no_membership')}
          hint={t('solo.no_centre_hint')}
          icon="account-alert-outline"
          action={
            <View style={styles.noCentre}>
              <Button mode="contained" icon="school-outline" onPress={() => router.push('/onboarding')} testID="no-centre-learn">
                {t('solo.use_without_centre')}
              </Button>
              <Button mode="outlined" onPress={() => void signOut()}>
                {t('auth.sign_out')}
              </Button>
            </View>
          }
        />
      </Screen>
    );
  }

  const platform = isPlatformRole(active.role);
  if (!platform && active.centre_status === 'suspended') {
    return (
      <Screen testID="centre-locked">
        <EmptyState
          title={t('platform.locked_title', { centre: active.centre_name ?? '' })}
          hint={[t('platform.locked_hint'), active.centre_status_reason].filter(Boolean).join('\n')}
          icon="lock-outline"
          action={
            <View style={styles.noCentre}>
              <Button mode="contained" icon="lifebuoy" onPress={() => router.push('/support')} testID="locked-support">
                {t('support.contact')}
              </Button>
              <Button mode="outlined" onPress={() => void signOut()}>
                {t('auth.sign_out')}
              </Button>
            </View>
          }
        />
        <RoleSwitcher />
      </Screen>
    );
  }

  const tab = ALL_TABS.find((key) => key === segments[1]);
  if (tab && !tabsForRole(active.role, active.modules).includes(tab)) return <Redirect href="/home" />;
  const wide = width >= WIDE_MIN;
  const visible = tabsForRole(active.role, active.modules, wide);

  return (
    <Tabs
      key={active.id}
      backBehavior="history"
      // wide: the side bar ends with who is signed in (profile, sign out) under the tabs
      tabBar={
        wide
          ? (props) => (
              <View style={styles.sideColumn}>
                {platform ? (
                  <>
                    <View style={styles.platformBrand}><SideBrand /></View>
                    <React.Suspense fallback={<View style={styles.flex} />}><PlatformNav prefix="tab" /></React.Suspense>
                  </>
                ) : (
                  <BottomTabBar {...props} />
                )}
                <View style={styles.sideFooter}>
                  <SidebarAccount />
                </View>
              </View>
            )
          : undefined
      }
      screenOptions={{
        headerShown: true,
        headerTitleAlign: 'left',
        headerStyle: styles.header,
        headerShadowVisible: false,
        headerTitleStyle: styles.headerTitle,
        headerTintColor: palette.ink,
        headerRight: () => (
          <View style={styles.headerRight}>
            {wide && active.centre_name ? (
              <Text variant="bodySmall" style={styles.headerCentre} numberOfLines={1}>
                {active.centre_name}
              </Text>
            ) : null}
            <LanguageMenu />
            <AccountMenu />
          </View>
        ),
        sceneStyle: { backgroundColor: theme.colors.background },
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: palette.muted,
        tabBarActiveBackgroundColor: wide ? theme.colors.primaryContainer : undefined,
        tabBarItemStyle: wide ? styles.sideItem : undefined,
        tabBarStyle: wide ? styles.sideBar : styles.bottomBar,
        tabBarLabelStyle: wide ? styles.sideLabel : styles.bottomLabel,
        tabBarBackground: wide
          ? () => (
              <View style={styles.sideBg}>
                <SideBrand />
              </View>
            )
          : undefined,
      }}
    >
      {ALL_TABS.map((tab) => (
        <Tabs.Screen
          key={tab}
          name={tab}
          options={{
            href: visible.includes(tab) ? undefined : null,
            // a tab without a button (phone: Staff opened from "More") gets a back arrow
            headerLeft: visible.includes(tab)
              ? undefined
              : () => (
                  <IconButton
                    icon="arrow-left"
                    testID="tab-back"
                    accessibilityLabel={t('common.back')}
                    onPress={() => (router.canGoBack() ? router.back() : router.navigate('/more'))}
                  />
                ),
            title: t(tabLabelKey(active.role, tab)),
            tabBarButtonTestID: `tab-${tab}`,
            tabBarIcon: ({ color, size, focused }) =>
              wide ? (
                <MaterialCommunityIcons name={TAB_ICONS[tab] as never} color={color as string} size={size} />
              ) : (
                <View style={[styles.pill, focused && { backgroundColor: theme.colors.primaryContainer }]}>
                  <MaterialCommunityIcons name={TAB_ICONS[tab] as never} color={color as string} size={22} />
                </View>
              ),
          }}
        />
      ))}
    </Tabs>
  );
}

function SideBrand() {
  return (
    <GradientBox style={styles.brand}>
      <View style={styles.brandRow}>
        <View style={styles.brandIcon}>
          <MaterialCommunityIcons name="school" size={20} color="#FFFFFF" />
        </View>
        <Text variant="titleSmall" style={styles.brandText} numberOfLines={1}>
          {APP_NAME}
        </Text>
      </View>
    </GradientBox>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  platformBrand: { padding: 12, paddingBottom: 0 },
  header: { backgroundColor: '#FFFFFF', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.line },
  headerTitle: { fontWeight: '700', fontSize: 20, color: palette.ink },
  noCentre: { gap: 8, alignItems: 'center' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10, marginRight: 16 },
  headerCentre: { color: palette.muted, maxWidth: 260 },
  bottomBar: { height: 68, paddingTop: 6, paddingBottom: 8, backgroundColor: '#FFFFFF', borderTopColor: palette.line },
  bottomLabel: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  pill: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  sideBar: { minWidth: 240, paddingTop: 84, paddingHorizontal: 12, flex: 1, borderRightWidth: 0, backgroundColor: '#FFFFFF', borderRightColor: palette.line },
  sideBg: { flex: 1, backgroundColor: '#FFFFFF', padding: 12 },
  sideColumn: { width: 256, backgroundColor: '#FFFFFF', borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: palette.line },
  sideFooter: { paddingHorizontal: 12, paddingBottom: 12 },
  sideItem: { borderRadius: 12, marginVertical: 2, overflow: 'hidden' },
  sideLabel: { fontSize: 14, fontWeight: '600' },
  brand: { borderRadius: 14, padding: 12 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  brandText: { color: '#FFFFFF', fontWeight: '800', flexShrink: 1 },
});
