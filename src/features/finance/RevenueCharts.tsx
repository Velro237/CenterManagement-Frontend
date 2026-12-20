import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import type { RevenueSeriesPoint } from '@/api/finance';
import { compactXAF, monthLabel } from '@/features/polish/BarChart';
import { formatDate, formatXAF } from '@/lib/format';
import { palette } from '@/theme';

/** Payment channels in a fixed order and colour (validated categorical slots; "other" is neutral grey). */
export const CHANNELS = ['cash', 'momo', 'orange', 'other'] as const;
export type Channel = (typeof CHANNELS)[number];
export const CHANNEL_COLORS: Record<Channel, string> = {
  cash: '#257de0',
  momo: '#00b894',
  orange: '#f47230',
  other: '#9CA3AF',
};

export function channelLabel(t: (k: string) => string, c: Channel): string {
  return c === 'cash' ? t('payment.method_cash') : c === 'momo' ? t('payment.method_momo') : c === 'orange' ? t('payment.method_orange') : t('payment.method_other');
}

function Legend({ values, total }: { values: Record<Channel, number>; total: number }) {
  const { t } = useTranslation();
  return (
    <View style={styles.legend}>
      {CHANNELS.filter((c) => c !== 'other' || values.other > 0).map((c) => (
        <View key={c} style={styles.legendItem} testID={`split-${c}`}>
          <View style={[styles.swatch, { backgroundColor: CHANNEL_COLORS[c] }]} />
          <Text variant="bodyMedium" style={styles.legendLabel}>
            {channelLabel(t, c)}
          </Text>
          <Text variant="bodyMedium" style={styles.legendValue}>
            {formatXAF(values[c])}
          </Text>
          <Text variant="bodySmall" style={styles.muted}>
            {total > 0 ? `${Math.round((values[c] / total) * 100)} %` : '–'}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** One horizontal bar split by channel (cash / MoMo / Orange / other) with a legend that carries the numbers. */
export function ChannelSplit({ values, testID }: { values: Record<Channel, number>; testID?: string }) {
  const total = CHANNELS.reduce((s, c) => s + values[c], 0);
  return (
    <View testID={testID} style={{ gap: 12 }}>
      <View style={styles.splitTrack} accessibilityRole="image">
        {total > 0
          ? CHANNELS.filter((c) => values[c] > 0).map((c) => (
              <View key={c} style={{ flex: values[c], backgroundColor: CHANNEL_COLORS[c] }} />
            ))
          : null}
      </View>
      <Legend values={values} total={total} />
    </View>
  );
}

function periodLabel(p: string, monthly: boolean, lang: string): string {
  return monthly ? monthLabel(p, lang) : formatDate(p).slice(0, 5);
}

/**
 * Stacked columns per day or month (cash / MoMo / Orange / other). Hover (web) or tap shows the
 * values of one column above the chart; with no selection the period total is shown.
 */
export function RevenueColumns({ series, monthly, testID }: { series: RevenueSeriesPoint[]; monthly: boolean; testID?: string }) {
  const { t, i18n } = useTranslation();
  const [sel, setSel] = useState<number | null>(null);
  const max = Math.max(1, ...series.map((s) => s.total));
  const height = 150;
  const point = sel != null ? series[sel] : null;
  const ticks = new Set([0, Math.floor((series.length - 1) / 2), series.length - 1]);
  return (
    <View testID={testID} style={{ gap: 8 }}>
      <View style={styles.tooltip} testID="revenue-tooltip">
        {point ? (
          <>
            <Text variant="labelLarge">{monthly ? monthLabel(point.period, i18n.language) : formatDate(point.period)}</Text>
            <Text variant="labelLarge" style={styles.legendValue}>
              {formatXAF(point.total)}
            </Text>
            {CHANNELS.filter((c) => point[c] > 0).map((c) => (
              <View key={c} style={styles.tipItem}>
                <View style={[styles.swatchSmall, { backgroundColor: CHANNEL_COLORS[c] }]} />
                <Text variant="bodySmall">{`${channelLabel(t, c)} ${formatXAF(point[c])}`}</Text>
              </View>
            ))}
          </>
        ) : (
          <Text variant="bodySmall" style={styles.muted}>
            {t('revenue.hover_hint')}
          </Text>
        )}
      </View>
      <View style={[styles.columns, { height }]} accessibilityRole="image">
        <Text variant="labelSmall" style={styles.maxLabel}>
          {compactXAF(max)}
        </Text>
        {series.map((s, i) => (
          <Pressable
            key={s.period}
            testID={`revenue-col-${i}`}
            style={styles.colHit}
            onHoverIn={() => setSel(i)}
            onHoverOut={() => setSel((v) => (v === i ? null : v))}
            onPress={() => setSel((v) => (v === i ? null : i))}
            accessibilityLabel={`${s.period} ${formatXAF(s.total)}`}
          >
            <View style={[styles.col, { opacity: sel == null || sel === i ? 1 : 0.45 }]}>
              {CHANNELS.slice()
                .reverse()
                .filter((c) => s[c] > 0)
                .map((c, k, arr) => (
                  <View
                    key={c}
                    style={{
                      height: Math.max(2, (s[c] / max) * (height - 18)),
                      backgroundColor: CHANNEL_COLORS[c],
                      marginTop: k === 0 ? 0 : 2,
                      borderTopLeftRadius: k === 0 ? 4 : 0,
                      borderTopRightRadius: k === 0 ? 4 : 0,
                      borderBottomLeftRadius: k === arr.length - 1 ? 1 : 0,
                    }}
                  />
                ))}
            </View>
          </Pressable>
        ))}
      </View>
      <View style={styles.axis}>
        {series.map((s, i) => (
          <Text key={s.period} variant="labelSmall" style={[styles.tick, styles.muted]} numberOfLines={1}>
            {ticks.has(i) ? periodLabel(s.period, monthly, i18n.language) : ''}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { gap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendLabel: { flex: 1, color: palette.ink },
  legendValue: { fontVariant: ['tabular-nums'], fontWeight: '600', color: palette.ink },
  muted: { color: palette.muted },
  swatch: { width: 12, height: 12, borderRadius: 3 },
  swatchSmall: { width: 8, height: 8, borderRadius: 2 },
  splitTrack: { flexDirection: 'row', height: 16, borderRadius: 4, overflow: 'hidden', backgroundColor: '#EEF1F7', gap: 2 },
  tooltip: { minHeight: 40, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  tipItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  columns: { flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: palette.line, paddingTop: 18 },
  maxLabel: { position: 'absolute', top: 0, left: 0, color: palette.muted },
  colHit: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 1 },
  col: { width: '70%', maxWidth: 28, justifyContent: 'flex-end' },
  axis: { flexDirection: 'row' },
  tick: { flex: 1, textAlign: 'center', overflow: 'visible' },
});
