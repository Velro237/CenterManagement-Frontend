import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { type AdminCentre, listAdminCentres } from '@/api/admin';
import { useAuth } from '@/auth/AuthProvider';
import { ChipFilter, countActive, FilterBar } from '@/components/filters';
import { ActionTile, AsyncView, EmptyState, Row, Screen, StatusChip, TileGrid } from '@/components/ui';
import { CENTRE_ALERTS, CENTRE_SORTS, type CentreAlert, centreAlerts, type CentreFilter, filterCentres, NO_FILTER } from '@/features/platform/centreFilters';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { platformMay, platformSections } from '@/navigation/platformAreas';
import { WIDE_MIN } from '@/navigation/SideNav';
import { palette, shadow } from '@/theme';

export const CENTRE_STATUS_COLORS: Record<string, string> = { active: '#0F9D58', suspended: '#C62828' };
export const ALERT_COLORS: Record<CentreAlert, string> = { expired: '#C62828', expiring: '#B45309', no_owner: '#C62828', no_login: '#B45309', limit: '#B45309' };

const uniq = <T extends string>(xs: (T | null | undefined)[]): T[] => [...new Set(xs.filter((x): x is T => !!x))].sort((a, b) => a.localeCompare(b));

function CentreRow({ c, wide, billing, onOrg }: { c: AdminCentre; wide: boolean; billing: boolean; onOrg: (id: string) => void }) {
  const { t } = useTranslation();
  const alerts = centreAlerts(c);
  const max = c.effective_limits?.max_students;
  const students = `${c.students}${max != null ? ` / ${max}` : ''}`;
  const place = [c.city, c.details?.region].filter(Boolean).join(', ');
  const owner = c.owners.map((o) => o.name).join(', ') || t('platform.no_owner');
  const term = c.plan_until ? t('plan.until', { date: formatDate(c.plan_until) }) : t('plan.open_ended');
  const chips = (
    <View style={styles.chips}>
      {c.status === 'suspended' ? <StatusChip label={t('platform.status.suspended')} color={CENTRE_STATUS_COLORS.suspended} /> : null}
      {alerts.map((a) => <StatusChip key={a} label={t(`platform.alert.${a}`)} color={ALERT_COLORS[a]} />)}
      {c.status === 'active' && alerts.length === 0 ? <StatusChip label={t('platform.status.active')} color={CENTRE_STATUS_COLORS.active} /> : null}
    </View>
  );
  const network = c.organisation_name ? (
    <Pressable onPress={() => onOrg(c.organisation_id!)} style={styles.org} accessibilityRole="button">
      <MaterialCommunityIcons name={c.is_headquarters ? 'office-building-marker' : 'sitemap-outline'} size={14} color={palette.brand} />
      <Text variant="bodySmall" style={styles.link} numberOfLines={1}>{c.is_headquarters ? `${c.organisation_name} · ${t('org.headquarters')}` : c.organisation_name}</Text>
    </Pressable>
  ) : null;
  if (!wide) {
    return (
      <Pressable style={styles.card} onPress={() => router.push(`/platform/centre/${c.id}`)} testID={`centre-${c.id}`} accessibilityRole="link">
        <Text style={styles.name}>{c.name}</Text>
        <Text variant="bodySmall" style={styles.muted}>{`${place} · ${owner}`}</Text>
        {network}
        <Text variant="bodySmall">{[`${t('platform.students')}: ${students}`, c.plan?.name, billing ? formatXAF(c.income_month) : null].filter(Boolean).join(' · ')}</Text>
        {chips}
      </Pressable>
    );
  }
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => router.push(`/platform/centre/${c.id}`)} testID={`centre-${c.id}`} accessibilityRole="link">
      <View style={styles.colName}>
        <Text style={styles.name} numberOfLines={1}>{c.name}</Text>
        <Text variant="bodySmall" style={styles.muted} numberOfLines={1}>{place}</Text>
        {network}
      </View>
      <Text variant="bodySmall" style={styles.colOwner} numberOfLines={2}>{owner}</Text>
      <Text variant="bodySmall" style={styles.colNum}>{students}</Text>
      <View style={styles.colPlan}>
        <Text variant="bodySmall" numberOfLines={1}>{c.plan?.name ?? '–'}</Text>
        <Text variant="bodySmall" style={styles.muted} numberOfLines={1}>{term}</Text>
      </View>
      {billing ? <Text variant="bodySmall" style={styles.colMoney}>{formatXAF(c.income_month)}</Text> : null}
      <Text variant="bodySmall" style={styles.colDate}>{c.last_login_at ? formatDate(c.last_login_at) : '–'}</Text>
      <View style={styles.colState}>{chips}</View>
    </Pressable>
  );
}

/** Platform: all centres as one compact, filterable list. On a phone the other areas come first as tiles. */
export function PlatformConsole() {
  const { t } = useTranslation();
  const { active } = useAuth();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_MIN;
  const centres = useAsync(() => listAdminCentres(), []);
  const [f, setF] = useState<CentreFilter>(NO_FILTER);
  const set = <K extends keyof CentreFilter>(k: K) => (v: CentreFilter[K]) => setF((x) => ({ ...x, [k]: v }));
  const billing = platformMay(active, 'billing');
  const areas = platformSections(active).flatMap((s) => s.areas).filter((a) => a.href.startsWith('/platform/'));
  return (
    <Screen testID="platform-screen" refreshing={centres.loading} onRefresh={centres.reload}>
      {!wide ? (
        <TileGrid>
          {areas.map((a, i) => <ActionTile key={a.key} index={i} icon={a.icon} label={t(a.label)} onPress={() => router.push(a.href as never)} testID={`platform-${a.key}-open`} />)}
        </TileGrid>
      ) : null}
      <AsyncView state={centres}>
        {(rows) => {
          const list = filterCentres(rows, f);
          const orgs = [...new Map(rows.filter((c) => c.organisation_id).map((c) => [c.organisation_id!, c.organisation_name ?? ''])).entries()];
          const plans = [...new Map(rows.filter((c) => c.plan).map((c) => [c.plan!.code, c.plan!.name])).entries()];
          return (
            <>
              <Row style={styles.head}>
                <View style={styles.flex}>
                  <FilterBar
                    testID="centres-filter"
                    searchTestID="centre-search"
                    placeholder={t('platform.search_centres')}
                    search={f.q}
                    onSearch={set('q')}
                    active={countActive(f.status, f.plan, f.city, f.org, f.alert)}
                    onReset={() => setF({ ...NO_FILTER, q: f.q, sort: f.sort })}
                    resultText={t('platform.centres_found', { count: list.length, total: rows.length })}
                  >
                    <ChipFilter testID="centres-status" label={t('common.status')} value={f.status} onChange={set('status')} options={(['active', 'suspended'] as const).map((v) => ({ value: v, label: t(`platform.status.${v}`), count: rows.filter((c) => c.status === v).length }))} />
                    <ChipFilter testID="centres-alert" label={t('platform.attention')} value={f.alert} onChange={set('alert')} options={CENTRE_ALERTS.map((v) => ({ value: v, label: t(`platform.alert.${v}`), count: rows.filter((c) => centreAlerts(c).includes(v)).length })).filter((o) => o.count > 0 || f.alert === o.value)} />
                    <ChipFilter testID="centres-plan" label={t('plan.plan')} value={f.plan} onChange={set('plan')} options={plans.map(([value, label]) => ({ value, label }))} />
                    <ChipFilter testID="centres-city" label={t('platform.city')} value={f.city} onChange={set('city')} options={uniq(rows.map((c) => c.city)).map((v) => ({ value: v, label: v }))} />
                    <ChipFilter testID="centres-org" label={t('org.network')} value={f.org} onChange={set('org')} options={[{ value: 'none', label: t('org.independent') }, ...orgs.map(([value, label]) => ({ value, label }))]} />
                    <ChipFilter testID="centres-sort" label={t('platform.sort_by')} showAll={false} value={f.sort} onChange={(v) => set('sort')(v ?? 'name')} options={CENTRE_SORTS.filter((v) => billing || v !== 'income').map((v) => ({ value: v, label: t(`platform.sort.${v}`) }))} />
                  </FilterBar>
                </View>
                {platformMay(active, 'centres') && platformMay(active, 'people') ? (
                  <Button mode="contained" icon="domain-plus" onPress={() => router.push('/platform/centre/new')} testID="platform-new-centre">{t('platform.new_centre')}</Button>
                ) : null}
              </Row>
              {list.length === 0 ? <EmptyState icon="domain" title={t('platform.no_centres')} /> : null}
              <View style={wide && list.length ? styles.table : styles.list}>
                {wide && list.length ? (
                  <View style={[styles.row, styles.tableHead]}>
                    <Text variant="labelSmall" style={[styles.colName, styles.muted]}>{t('platform.centre')}</Text>
                    <Text variant="labelSmall" style={[styles.colOwner, styles.muted]}>{t('people.responsibles')}</Text>
                    <Text variant="labelSmall" style={[styles.colNum, styles.muted]}>{t('platform.students')}</Text>
                    <Text variant="labelSmall" style={[styles.colPlan, styles.muted]}>{t('plan.plan')}</Text>
                    {billing ? <Text variant="labelSmall" style={[styles.colMoney, styles.muted]}>{t('platform.sort.income')}</Text> : null}
                    <Text variant="labelSmall" style={[styles.colDate, styles.muted]}>{t('platform.last_login')}</Text>
                    <Text variant="labelSmall" style={[styles.colState, styles.muted]}>{t('common.status')}</Text>
                  </View>
                ) : null}
                {list.map((c) => <CentreRow key={c.id} c={c} wide={wide} billing={billing} onOrg={set('org')} />)}
              </View>
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 260 },
  head: { alignItems: 'flex-start' },
  muted: { color: palette.muted },
  link: { color: palette.brand, flexShrink: 1 },
  name: { fontWeight: '700' },
  org: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', maxWidth: '100%' },
  list: { gap: 8 },
  table: { backgroundColor: '#FFFFFF', borderRadius: 14, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  tableHead: { backgroundColor: palette.canvas, minHeight: 36, borderTopWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8, minHeight: 56, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
  pressed: { backgroundColor: palette.brandSoft },
  card: { ...shadow, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 12, gap: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  colName: { flex: 3, minWidth: 0 },
  colOwner: { flex: 2, minWidth: 0 },
  colNum: { width: 76 },
  colPlan: { flex: 1.6, minWidth: 0 },
  colMoney: { width: 104 },
  colDate: { width: 80 },
  colState: { flex: 1.8, minWidth: 0 },
});
