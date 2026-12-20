import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Chip, List, Text } from 'react-native-paper';

import { changePct, getRevenueAnalysis, type RevenueAnalysis } from '@/api/finance';
import { useActive } from '@/auth/AuthProvider';
import { BarList } from '@/components/finance';
import { AsyncView, EmptyState, Panel, Row, Screen, StatCard, StatGrid } from '@/components/ui';
import { ChannelSplit, RevenueColumns } from '@/features/finance/RevenueCharts';
import { formatDate, formatXAF, isoDate, monthRange } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { palette } from '@/theme';

type Preset = 'this_month' | 'last_month' | 'd30' | 'd90' | 'd365';
const PRESETS: Preset[] = ['this_month', 'last_month', 'd30', 'd90', 'd365'];

function range(p: Preset): [string, string] {
  if (p === 'this_month') return [monthRange(0)[0], isoDate()];
  if (p === 'last_month') return monthRange(-1);
  const days = p === 'd30' ? 30 : p === 'd90' ? 90 : 365;
  const from = new Date();
  from.setDate(from.getDate() - (days - 1));
  return [isoDate(from), isoDate()];
}

function Change({ now, before }: { now: number; before: number }) {
  const { t } = useTranslation();
  const c = changePct(now, before);
  if (c == null) return null;
  const up = c >= 0;
  return (
    <Text variant="bodySmall" style={{ color: up ? palette.success : palette.danger }} testID="revenue-change">
      {`${up ? '▲' : '▼'} ${Math.abs(c)} % ${t('revenue.vs_previous', { amount: formatXAF(before) })}`}
    </Text>
  );
}

/**
 * Revenue analysis for the owner / branch manager / remote director: cash vs Mobile Money (MTN MoMo,
 * Orange Money), desk vs online, trend, breakdowns and the open balance by age.
 */
export default function RevenueScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const allowed = role === 'owner' || role === 'director_viewer';
  const [preset, setPreset] = useState<Preset>('this_month');
  const [from, to] = range(preset);
  const state = useAsync(() => getRevenueAnalysis(centreId!, from, to), [centreId, from, to], !!centreId && allowed);

  return (
    <Screen testID="revenue-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('revenue.title') }} />
      {!allowed ? <EmptyState icon="lock-outline" title={t('errors.right_missing')} /> : null}
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {PRESETS.map((p) => (
          <Chip key={p} testID={`revenue-preset-${p}`} selected={preset === p} showSelectedOverlay onPress={() => setPreset(p)}>
            {t(`revenue.preset.${p}`)}
          </Chip>
        ))}
      </Row>
      {allowed ? <AsyncView state={state}>{(d) => <Analysis d={d} />}</AsyncView> : null}
    </Screen>
  );
}

function Analysis({ d }: { d: RevenueAnalysis }) {
  const { t } = useTranslation();
  const pct = (n: number) => (d.total > 0 ? `${Math.round((n / d.total) * 100)} %` : '–');
  const weekdays = t('revenue.weekdays').split(',');
  return (
    <>
      <Text variant="bodySmall" style={{ color: palette.muted }}>
        {`${formatDate(d.from)} – ${formatDate(d.to)} · ${t('revenue.payments', { count: d.count })}`}
      </Text>
      <StatGrid>
        <StatCard testID="revenue-total" label={t('revenue.total')} value={formatXAF(d.total)} tone="good" />
        <StatCard testID="revenue-cash" label={`${t('payment.method_cash')} · ${pct(d.cash)}`} value={formatXAF(d.cash)} />
        <StatCard testID="revenue-mobile" label={`${t('revenue.mobile')} · ${pct(d.mobile)}`} value={formatXAF(d.mobile)} />
        <StatCard
          testID="revenue-rate"
          label={t('revenue.collection_rate')}
          value={d.collection.rate == null ? '–' : `${d.collection.rate} %`}
          tone={d.collection.rate != null && d.collection.rate < 70 ? 'warn' : undefined}
        />
      </StatGrid>
      <Change now={d.total} before={d.previous.total} />

      <Panel title={t('revenue.split')} icon="cellphone-check" testID="revenue-split">
        <ChannelSplit values={{ cash: d.cash, momo: d.momo, orange: d.orange, other: d.other }} />
        <Text variant="bodySmall" style={{ color: palette.muted }}>
          {`${t('revenue.desk')} ${formatXAF(d.desk)} · ${t('revenue.online')} ${formatXAF(d.online)} · ${t('revenue.average')} ${formatXAF(d.average)}`}
        </Text>
      </Panel>

      <Panel title={t(d.granularity === 'month' ? 'revenue.by_month' : 'revenue.by_day')} icon="chart-bar" testID="revenue-series">
        {d.total > 0 ? <RevenueColumns series={d.series} monthly={d.granularity === 'month'} /> : <Text>{t('revenue.none')}</Text>}
      </Panel>

      <Panel title={t('revenue.by_staff')} icon="account-cash-outline" testID="revenue-staff">
        {d.by_staff.length === 0 ? <Text>{t('revenue.none')}</Text> : null}
        {d.by_staff.map((s) => (
          <List.Item
            key={s.staff_id ?? 'online'}
            title={`${s.online ? t('revenue.online') : (s.name ?? t('revenue.no_staff'))} · ${formatXAF(s.total)}`}
            description={`${t('payment.method_cash')} ${formatXAF(s.cash)} · ${t('revenue.mobile')} ${formatXAF(s.mobile)}${s.other ? ` · ${t('payment.method_other')} ${formatXAF(s.other)}` : ''} · ${t('revenue.payments', { count: s.count })}`}
            titleNumberOfLines={2}
            descriptionNumberOfLines={3}
            left={(p) => <List.Icon {...p} icon={s.online ? 'cellphone' : s.staff_id ? 'account' : 'database-import-outline'} />}
          />
        ))}
      </Panel>

      <View style={{ gap: 16 }}>
        {d.by_type.length ? (
          <Panel title={t('revenue.by_type')} icon="tag-outline">
            <BarList items={d.by_type.map((x) => ({ label: t(`fee.${x.type}`, { defaultValue: x.type }), value: Number(x.amount) }))} labelWidth={110} />
          </Panel>
        ) : null}
        {d.by_level.length ? (
          <Panel title={t('revenue.by_level')} icon="stairs">
            <BarList items={d.by_level.map((x) => ({ label: x.level ?? t('fee.other'), value: Number(x.amount) }))} />
          </Panel>
        ) : null}
        <Panel title={t('revenue.by_weekday')} icon="calendar-week">
          <BarList items={d.by_weekday.map((x) => ({ label: weekdays[x.dow - 1] ?? String(x.dow), value: Number(x.amount) }))} />
        </Panel>
        <Panel title={t('revenue.outstanding')} icon="alert-circle-outline" testID="revenue-aging">
          <Text variant="bodyMedium">
            {`${formatXAF(d.outstanding.total)} · ${t('revenue.students', { count: d.outstanding.students })} · ${t('dashboard.overdue')} ${formatXAF(d.outstanding.overdue)}`}
          </Text>
          <BarList items={d.outstanding.aging.map((a) => ({ label: t(`revenue.aging.${a.bucket}`), value: Number(a.amount) }))} labelWidth={110} />
          <Text variant="bodySmall" style={{ color: palette.muted }}>
            {t('revenue.collection_hint', { expected: formatXAF(d.collection.expected), paid: formatXAF(d.collection.paid) })}
          </Text>
        </Panel>
        {d.app_pass_commission ? (
          <Text variant="bodySmall" style={{ color: palette.muted }}>
            {t('revenue.commission', { amount: formatXAF(d.app_pass_commission) })}
          </Text>
        ) : null}
      </View>
    </>
  );
}
