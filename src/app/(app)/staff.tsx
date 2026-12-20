import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import type { TFunction } from 'i18next';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Chip, Searchbar, Text } from 'react-native-paper';

import { listStaff, type StaffRow } from '@/api/admin';
import { useActive, useFeature } from '@/auth/AuthProvider';
import { AsyncView, Avatar, EmptyState, ListCard, Screen, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { palette, spacing } from '@/theme';

export { staffActions } from '@/features/staff/StaffActions';

type Filter = 'all' | 'management' | 'front_desk' | 'teacher' | 'tutor';
const FILTERS: Filter[] = ['all', 'management', 'front_desk', 'teacher', 'tutor'];

export function matchesFilter(s: StaffRow, f: Filter): boolean {
  if (f === 'all') return true;
  if (f === 'management') return s.role === 'owner' || s.role === 'director_viewer';
  return s.role === f;
}

/** "Secrétaire · Temps plein · 90 000 FCFA / mois" */
export function staffSummary(t: TFunction, s: StaffRow): string {
  const e = s.employment;
  const parts: string[] = [];
  if (e?.job_title) parts.push(e.job_title);
  if (e?.work_time) parts.push(t(`employment.work_time.${e.work_time}`) + (e.weekly_hours ? ` (${t('employment.hours_week', { hours: e.weekly_hours })})` : ''));
  if (e?.pay_type === 'monthly' && e.monthly_salary != null) parts.push(t('employment.per_month', { amount: formatXAF(e.monthly_salary) }));
  else if ((e?.pay_type === 'hourly' || !e) && s.hourly_rate != null) parts.push(t('employment.per_hour', { amount: formatXAF(s.hourly_rate) }));
  return parts.join(' · ');
}

function StaffListRow({ s }: { s: StaffRow }) {
  const { t } = useTranslation();
  const summary = staffSummary(t, s);
  const start = s.employment?.start_date;
  return (
    <Pressable
      testID={`staff-${s.membership_id}`}
      accessibilityRole="button"
      onPress={() => router.push(`/staff-member/${s.membership_id}`)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={s.full_name} path={s.avatar_path} size={46} />
      <View style={styles.flex}>
        <View style={styles.nameRow}>
          <Text variant="titleSmall" numberOfLines={1} style={styles.name}>
            {s.full_name}
            {s.is_me ? ` (${t('staff.me')})` : ''}
          </Text>
          <StatusChip label={t(`roles.${s.role === 'director_viewer' ? 'director_viewer_short' : s.role}`)} color={palette.brand} />
          {s.status !== 'active' ? <StatusChip label={t(`staff.status.${s.status}`)} color={palette.danger} /> : null}
        </View>
        <Text variant="bodySmall" style={styles.muted} numberOfLines={1}>
          {summary || t('employment.not_set')}
        </Text>
        <Text variant="bodySmall" style={styles.muted} numberOfLines={1}>
          {[start ? t('employment.since', { date: formatDate(start) }) : null, s.role === 'teacher' ? t('staff.open_classes', { count: s.open_classes }) : null, s.phone || s.email]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={palette.muted} />
    </Pressable>
  );
}

/** Personnel: the team with salary and working time at a glance, add staff, payroll and contract template. */
export default function StaffScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const payroll = useFeature('payroll');
  const staff = useAsync(() => listStaff(centreId!), [centreId], !!centreId);
  useReloadOnReturn(staff.reload, useFocusEffect);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const rows = useMemo(() => staff.data ?? [], [staff.data]);
  const stats = useMemo(() => {
    const active = rows.filter((s) => s.status === 'active');
    return {
      active: active.length,
      teachers: active.filter((s) => s.role === 'teacher' || s.role === 'tutor').length,
      payroll: active.reduce((sum, s) => sum + (s.employment?.pay_type === 'monthly' ? (s.employment.monthly_salary ?? 0) : 0), 0),
      missing: active.filter((s) => s.role !== 'owner' && s.role !== 'director_viewer' && !(s.employment?.pay_type === 'monthly' ? s.employment.monthly_salary != null : s.hourly_rate != null)).length,
    };
  }, [rows]);
  const needle = q.trim().toLowerCase();
  const shown = rows.filter((s) => matchesFilter(s, filter) && (!needle || [s.full_name, s.phone, s.email, s.employment?.job_title].some((v) => v?.toLowerCase().includes(needle))));

  return (
    <Screen testID="staff-screen" refreshing={staff.loading} onRefresh={staff.reload}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Text variant="headlineSmall" style={styles.title}>
            {t('staff.team')}
          </Text>
          <Text variant="bodySmall" style={styles.muted}>
            {t('staff.list_hint')}
          </Text>
        </View>
        <Button mode="contained" icon="account-plus" onPress={() => router.push('/staff-new')} testID="staff-add">
          {t('staff.add')}
        </Button>
      </View>
      <View style={styles.tools}>
        {payroll ? (
          <Button mode="outlined" icon="cash-multiple" compact onPress={() => router.push('/payroll')} testID="staff-payroll">
            {t('payroll.title')}
          </Button>
        ) : null}
        <Button mode="outlined" icon="file-document-edit-outline" compact onPress={() => router.push('/staff-contract-template')} testID="staff-contract-template">
          {t('contracts.template')}
        </Button>
      </View>
      <StatGrid>
        <StatCard label={t('staff.stats.active')} value={stats.active} icon="account-group" />
        <StatCard label={t('staff.stats.teachers')} value={stats.teachers} icon="human-male-board" />
        <StatCard label={t('staff.stats.monthly')} value={formatXAF(stats.payroll)} icon="cash" testID="staff-monthly-total" />
        <StatCard label={t('staff.stats.missing')} value={stats.missing} icon="alert-circle-outline" tone={stats.missing ? 'warn' : 'good'} />
      </StatGrid>
      <Searchbar placeholder={t('staff.search')} value={q} onChangeText={setQ} testID="staff-search" />
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Chip key={f} mode={filter === f ? 'flat' : 'outlined'} selected={filter === f} showSelectedCheck={false} onPress={() => setFilter(f)} testID={`staff-filter-${f}`} compact>
            {t(`staff.filter.${f}`)} ({rows.filter((s) => matchesFilter(s, f)).length})
          </Chip>
        ))}
      </View>
      <AsyncView state={staff}>
        {() =>
          shown.length ? (
            <ListCard>
              {shown.map((s) => (
                <StaffListRow key={s.membership_id} s={s} />
              ))}
            </ListCard>
          ) : (
            <EmptyState title={t('staff.empty')} icon="account-search" />
          )
        }
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' },
  title: { fontWeight: '700' },
  tools: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  chips: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 12, paddingHorizontal: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.line },
  pressed: { backgroundColor: palette.canvas },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  name: { fontWeight: '700', flexShrink: 1 },
  muted: { color: palette.muted },
});
