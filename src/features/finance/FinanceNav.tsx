import { type Href, router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { IconBadge } from '@/components/ui';
import { palette, radius, spacing } from '@/theme';

export interface FinanceLink {
  title: string;
  icon: string;
  href: Href;
  testID: string;
}

/** The finance pages in named groups instead of one row of equal buttons. */
export function FinanceNav({ groups }: { groups: { title: string; links: FinanceLink[] }[] }) {
  const { t } = useTranslation();
  const shown = groups.filter((g) => g.links.length > 0);
  if (!shown.length) return null;
  return (
    <View style={styles.groups} accessibilityLabel={t('fin.pages')} testID="finance-nav">
      {shown.map((g) => (
        <View key={g.title} style={styles.group}>
          <Text variant="labelMedium" style={styles.title}>{g.title}</Text>
          <View style={styles.links}>
            {g.links.map((l) => (
              <Pressable key={l.testID} testID={l.testID} accessibilityRole="link" onPress={() => router.push(l.href)} style={(s) => [styles.link, ((s as { hovered?: boolean }).hovered || s.pressed) && styles.on]}>
                <IconBadge icon={l.icon} size={16} />
                <Text variant="labelLarge" numberOfLines={2} style={styles.label}>{l.title}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  group: { flexGrow: 1, flexBasis: 220, gap: 6 },
  title: { color: palette.muted, fontWeight: '600' },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  link: { flexGrow: 1, flexBasis: 160, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FFFFFF' },
  on: { borderColor: palette.brand, backgroundColor: palette.brandSoft },
  label: { flex: 1, minWidth: 0, overflow: 'hidden' },
});
