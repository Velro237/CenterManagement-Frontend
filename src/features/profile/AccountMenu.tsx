import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Divider, Menu, Text } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';
import { Avatar } from '@/components/ui';
import { chooseLanguage } from '@/features/common/LanguagePicker';
import { isLanguage, LANGUAGE_NAMES, LANGUAGES } from '@/i18n';
import { palette } from '@/theme';

function roleLine(t: (k: string) => string, active: ReturnType<typeof useAuth>['active']) {
  if (!active) return '';
  return `${active.via_org ? t('org.head_short') : t(`roles.${active.role}`)}${active.centre_name ? ` · ${active.centre_name}` : ''}`;
}

/** Avatar at the top right of every screen: opens My profile, language and sign out. */
export function AccountMenu() {
  const { t, i18n } = useTranslation();
  const { profile, active, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const lang = i18n.language.slice(0, 2);
  const go = (fn: () => void) => {
    setOpen(false);
    fn();
  };
  return (
    <Menu
      visible={open}
      onDismiss={() => setOpen(false)}
      anchorPosition="bottom"
      anchor={
        <Pressable
          testID="account-menu"
          accessibilityRole="button"
          accessibilityLabel={t('profile.account_menu')}
          onPress={() => setOpen(true)}
          hitSlop={6}
        >
          <Avatar name={profile?.full_name} path={profile?.avatar_path} size={34} />
        </Pressable>
      }
    >
      <View style={styles.head}>
        <Text variant="titleSmall" numberOfLines={1}>
          {profile?.full_name ?? ''}
        </Text>
        <Text variant="bodySmall" style={styles.muted} numberOfLines={1}>
          {roleLine(t, active)}
        </Text>
      </View>
      <Divider />
      <Menu.Item testID="account-profile" leadingIcon="account-circle-outline" title={t('profile.title')} onPress={() => go(() => router.push('/profile'))} />
      <Divider />
      {LANGUAGES.map((l) => (
        <Menu.Item
          key={l}
          testID={`account-lang-${l}`}
          leadingIcon={l === lang ? 'check' : 'translate'}
          title={LANGUAGE_NAMES[l]}
          onPress={() => go(() => (isLanguage(l) ? void chooseLanguage(l, true) : undefined))}
        />
      ))}
      <Divider />
      <Menu.Item testID="account-sign-out" leadingIcon="logout" title={t('auth.sign_out')} onPress={() => go(() => void signOut())} />
    </Menu>
  );
}

/** Bottom of the side bar (wide screens): who is signed in, link to the profile, sign out. */
export function SidebarAccount() {
  const { t } = useTranslation();
  const { profile, active, signOut } = useAuth();
  return (
    <View style={styles.side} testID="sidebar-account">
      <Pressable
        testID="sidebar-profile"
        accessibilityRole="button"
        accessibilityLabel={t('profile.title')}
        onPress={() => router.push('/profile')}
        style={({ pressed }) => [styles.sideRow, pressed && styles.sideHover]}
      >
        <Avatar name={profile?.full_name} path={profile?.avatar_path} size={36} />
        <View style={styles.flex}>
          <Text variant="labelLarge" numberOfLines={1}>
            {profile?.full_name ?? ''}
          </Text>
          <Text variant="bodySmall" style={styles.muted} numberOfLines={1}>
            {roleLine(t, active)}
          </Text>
        </View>
      </Pressable>
      <Button testID="sidebar-sign-out" icon="logout" mode="text" compact textColor={palette.muted} onPress={() => void signOut()} style={styles.signOut}>
        {t('auth.sign_out')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, paddingVertical: 8, maxWidth: 260 },
  muted: { color: palette.muted },
  flex: { flex: 1, minWidth: 0 },
  side: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line, paddingTop: 8, gap: 2 },
  sideRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 12 },
  sideHover: { backgroundColor: palette.brandSoft },
  signOut: { alignSelf: 'flex-start' },
});
