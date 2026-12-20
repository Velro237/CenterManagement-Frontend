import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { StatusChip } from '@/components/ui';
import { formatXAF } from '@/lib/format';
import { palette, statusColors } from '@/theme';

export function FeeStatusChip({ status, overdue }: { status: string; overdue?: boolean }) {
  const { t } = useTranslation();
  const key = overdue && status !== 'paid' ? 'overdue' : status;
  return <StatusChip label={t(`fee.status.${key}`)} color={statusColors[key] ?? '#6B7280'} />;
}

/** Simple horizontal bar list (no chart library: light on low-end phones). */
export function BarList({ items, format = formatXAF, labelWidth = 70 }: { items: { label: string; value: number }[]; format?: (n: number) => string; labelWidth?: number }) {
  const theme = useTheme();
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <View style={styles.list}>
      {items.map((i) => (
        <View key={i.label} style={styles.row}>
          <Text style={[styles.label, { width: labelWidth }]} numberOfLines={1}>
            {i.label}
          </Text>
          <View style={styles.track}>
            <View
              style={[
                styles.bar,
                { width: `${Math.max(2, (i.value / max) * 100)}%`, backgroundColor: i.value === max && i.value > 0 ? palette.brandAccent : theme.colors.primary },
              ]}
            />
          </View>
          <Text style={styles.value} numberOfLines={1}>
            {format(i.value)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { width: 70, color: palette.muted, fontWeight: '500' },
  track: { flex: 1, height: 10, backgroundColor: '#EEF1F7', borderRadius: 5, overflow: 'hidden' },
  bar: { height: 10, borderRadius: 5 },
  value: { width: 120, textAlign: 'right', fontVariant: ['tabular-nums'], fontWeight: '600', color: palette.ink },
});
