import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';
import { GradientBox } from '@/components/ui';
import { APP_NAME } from '@/config';
import { SidebarAccount } from '@/features/profile/AccountMenu';
import { isPlatformRole, TAB_ICONS, tabLabelKey, tabsForRole } from '@/navigation/roles';
import { palette } from '@/theme';

// only the platform team needs it
const PlatformNav = React.lazy(() => import('@/navigation/PlatformNav').then((m) => ({ default: m.PlatformNav })));

/** Width from which the app shows a side bar instead of the bottom tab bar. */
export const WIDE_MIN = 900;

/**
 * Side bar for screens outside the tab group on a wide screen (student file, settings, profile, …):
 * same entries as the tab side bar, so the PC layout does not fall back to a phone layout one level down.
 */
export function SideNav() {
  const { t } = useTranslation();
  const { active } = useAuth();
  if (!active) return null;
  const tabs = tabsForRole(active.role, active.modules, true);
  return (
    <View style={styles.bar} testID="side-nav">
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
      {isPlatformRole(active.role) ? <React.Suspense fallback={<View style={styles.flex} />}><PlatformNav prefix="side" /></React.Suspense> : (
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {tabs.map((tab) => (
          <Pressable
            key={tab}
            testID={`side-${tab}`}
            accessibilityRole="link"
            // back to the tabs already in the history (or replace this screen), never a second copy of them
            onPress={() => router.dismissTo(`/${tab}` as never)}
            style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
          >
            <MaterialCommunityIcons name={TAB_ICONS[tab] as never} size={24} color={palette.muted} />
            <Text style={styles.label} numberOfLines={1}>
              {t(tabLabelKey(active.role, tab))}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      )}
      <SidebarAccount />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { width: 256, padding: 12, backgroundColor: '#FFFFFF', borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: palette.line },
  brand: { borderRadius: 14, padding: 12 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  brandText: { color: '#FFFFFF', fontWeight: '800', flexShrink: 1 },
  list: { flex: 1, marginTop: 18 },
  listContent: { gap: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, height: 54, borderRadius: 12 },
  itemPressed: { backgroundColor: palette.brandSoft },
  label: { fontSize: 14, fontWeight: '600', color: palette.muted },
});
