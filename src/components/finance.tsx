import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { StatusChip } from '@/components/ui';
import { formatXAF } from '@/lib/format';
import { statusColors } from '@/theme';

export function FeeStatusChip({ status, overdue }: { status: string; overdue?: boolean }) {
  const { t } = useTranslation();
  const key = overdue && status !== 'paid' ? 'overdue' : status;
  return <StatusChip label={t(`fee.status.${key}`)} color={statusColors[key] ?? '#6B7280'} />;
}

/** Simple horizontal bar list (no chart library: light on low-end phones). */
export function BarList({ items, format = formatXAF }: { items: { label: string; value: number }[]; format?: (n: number) => string }) {
  const theme = useTheme();
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <View style={styles.list}>
      {items.map((i) => (
        <View key={i.label} style={styles.row}>
          <Text style={styles.label} numberOfLines={1}>
            {i.label}
          </Text>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${Math.max(2, (i.value / max) * 100)}%`, backgroundColor: theme.colors.primary }]} />
          </View>
          <Text style={styles.value}>{format(i.value)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { width: 70 },
  track: { flex: 1, height: 12, backgroundColor: '#E5E7EB', borderRadius: 6, overflow: 'hidden' },
  bar: { height: 12, borderRadius: 6 },
  value: { width: 120, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
