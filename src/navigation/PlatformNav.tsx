import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, usePathname } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';
import { platformSections } from '@/navigation/platformAreas';
import { palette } from '@/theme';

const TAB_ROUTES = ['/home', '/admin', '/exams', '/more'];

/** Side bar entries of the platform back office (wide screens): every area is one click away. */
export function PlatformNav({ prefix }: { prefix: 'tab' | 'side' }) {
  const { t } = useTranslation();
  const { active } = useAuth();
  const path = usePathname();
  const isActive = (href: string) => path === href || (href === '/admin' ? path.startsWith('/platform/centre') : href !== '/home' && path.startsWith(`${href}/`));
  return (
    <ScrollView style={styles.list} contentContainerStyle={styles.content} testID="platform-nav">
      {platformSections(active).map((s) => (
        <View key={s.key} style={styles.section}>
          <Text variant="labelSmall" style={styles.heading}>{t(`platform.section.${s.key}`)}</Text>
          {s.areas.map((a) => {
            const on = isActive(a.href);
            return (
              <Pressable
                key={a.key}
                testID={`${prefix}-${a.key}`}
                accessibilityRole="link"
                accessibilityState={{ selected: on }}
                // the areas are siblings: moving between them never piles up copies of the same screens
                onPress={() => (TAB_ROUTES.includes(a.href) ? router.dismissTo(a.href as never) : prefix === 'tab' ? router.push(a.href as never) : router.replace(a.href as never))}
                style={({ pressed }) => [styles.item, (on || pressed) && styles.on]}
              >
                <MaterialCommunityIcons name={a.icon as never} size={20} color={on ? palette.brand : palette.muted} />
                <Text style={[styles.label, on && styles.labelOn]} numberOfLines={1}>{t(a.label)}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, marginTop: 8 },
  content: { gap: 10, paddingBottom: 12 },
  section: { gap: 2 },
  heading: { color: palette.muted, textTransform: 'uppercase', letterSpacing: 0.6, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, minHeight: 40, borderRadius: 10 },
  on: { backgroundColor: palette.brandSoft },
  label: { fontSize: 14, fontWeight: '600', color: palette.muted, flexShrink: 1 },
  labelOn: { color: palette.brand },
});
