import React from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';

/** Minimal bar chart with plain Views: light enough for low-end Android, readable values on every bar. */
export function BarChart({ data, format = String, color = '#0B5FFF', height = 120, testID }: { data: { label: string; value: number | null }[]; format?: (n: number) => string; color?: string; height?: number; testID?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value ?? 0));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: height + 36 }} testID={testID} accessibilityRole="image">
      {data.map((d) => (
        <View key={d.label} style={{ flex: 1, alignItems: 'center' }}>
          <Text variant="labelSmall" numberOfLines={1}>
            {d.value == null ? '–' : format(d.value)}
          </Text>
          <View style={{ width: '70%', height: Math.max(2, ((d.value ?? 0) / max) * height), backgroundColor: d.value == null ? '#E0E0E0' : color, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
          <Text variant="labelSmall" numberOfLines={1}>
            {d.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** "2026-11" → "nov." in the UI language */
export function monthLabel(ym: string, lang = 'fr'): string {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(lang, { month: 'short', timeZone: 'UTC' });
}

/** Compact XAF for chart labels: 1 250 000 → "1,3 M", 85 000 → "85 k" */
export function compactXAF(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',')} M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)} k`;
  return String(n);
}
