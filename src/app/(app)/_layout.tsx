import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions } from 'react-native';
import { Button, useTheme } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';
import { EmptyState, Loading, Screen } from '@/components/ui';
import { RoleSwitcher } from '@/features/common/RoleSwitcher';
import { ALL_TABS, TAB_ICONS, tabLabelKey, tabsForRole } from '@/navigation/roles';

export default function AppLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { ready, session, active, memberships, signOut } = useAuth();

  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/login" />;
  if (memberships.length === 0 || !active) {
    return (
      <Screen>
        <EmptyState
          title={t('auth.no_membership')}
          icon="account-alert-outline"
          action={
            <Button mode="outlined" onPress={() => void signOut()}>
              {t('auth.sign_out')}
            </Button>
          }
        />
      </Screen>
    );
  }

  if (active.role !== 'super_admin' && active.centre_status === 'suspended') {
    return (
      <Screen testID="centre-locked">
        <EmptyState
          title={t('platform.locked_title', { centre: active.centre_name ?? '' })}
          hint={[t('platform.locked_hint'), active.centre_status_reason].filter(Boolean).join('\n')}
          icon="lock-outline"
          action={
            <Button mode="outlined" onPress={() => void signOut()}>
              {t('auth.sign_out')}
            </Button>
          }
        />
        <RoleSwitcher />
      </Screen>
    );
  }

  const visible = tabsForRole(active.role, active.modules);
  const wide = width >= 900;

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerTitleAlign: 'left',
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: theme.colors.primary,
        tabBarStyle: wide ? { minWidth: 220 } : { height: 62, paddingBottom: 6 },
        tabBarLabelStyle: { fontSize: 12 },
      }}
    >
      {ALL_TABS.map((tab) => (
        <Tabs.Screen
          key={tab}
          name={tab}
          options={{
            href: visible.includes(tab) ? undefined : null,
            title: t(tabLabelKey(active.role, tab)),
            tabBarButtonTestID: `tab-${tab}`,
            tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name={TAB_ICONS[tab] as never} color={color as string} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
