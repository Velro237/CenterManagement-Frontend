import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, List, Text, TextInput } from 'react-native-paper';

import {
  type AdminCentre,
  CENTRE_LIMIT_KEYS,
  type CentreDetail,
  type CentreLimitKey,
  centreUsage,
  commissionError,
  filled,
  getCentreDetail,
  limitsPatch,
  listAdminCentres,
  setCentreStatus,
  setMembershipStatus,
  updateCentre,
} from '@/api/admin';
import { type AdminOrganisation, adminOrganisations } from '@/api/orgs';
import { useAuth } from '@/auth/AuthProvider';
import type { PlatformRight } from '@/auth/types';
import { BarList } from '@/components/finance';
import { TabChips } from '@/components/filters';
import { AsyncView, Panel, Row, Screen, SectionTitle, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { centreAlerts } from '@/features/platform/centreFilters';
import { CentreFields, centreForm, centreFormValid, detailsOf } from '@/features/platform/CentreFields';
import { CentreLanguagesCard } from '@/features/platform/CentreLanguages';
import { CentreModulesCard } from '@/features/platform/CentreModulesCard';
import { BranchRightCard } from '@/features/org/BranchRightCard';
import { ALERT_COLORS, CENTRE_STATUS_COLORS } from '@/features/platform/PlatformConsole';
import { ResponsiblesCard } from '@/features/platform/ResponsiblesCard';
import { useAction } from '@/features/platform/useAction';
import { monthLabel } from '@/features/polish/BarChart';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { platformMay } from '@/navigation/platformAreas';
import { palette } from '@/theme';

function MasterData({ c, onSaved }: { c: AdminCentre; onSaved: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState(() => centreForm(c));
  const a = useAction();
  return (
    <Panel title={t('platform.master_data')} icon="card-text-outline">
      <CentreFields value={f} onChange={setF} prefix="edit-centre" />
      {a.error ? <HelperText type="error" testID="master-error">{a.error}</HelperText> : null}
      <Button
        mode="contained-tonal"
        loading={a.busy}
        disabled={a.busy || !centreFormValid(f)}
        testID="save-master"
        onPress={async () => {
          const ok = await a.run(async () => {
            await updateCentre(c.id, { name: f.name.trim(), city: f.city.trim(), contact: filled({ ...c.contact, ...f.contact }), details: filled(detailsOf(f)) });
            return true;
          });
          if (ok) onSaved();
        }}
      >
        {t('common.save')}
      </Button>
    </Panel>
  );
}

function CommissionAndLimits({ c, onSaved }: { c: AdminCentre; onSaved: () => void }) {
  const { t } = useTranslation();
  const [price, setPrice] = useState(String(c.commission_settings.app_pass_price ?? ''));
  const [share, setShare] = useState(String(c.commission_settings.centre_share ?? ''));
  const [lim, setLim] = useState<Record<CentreLimitKey, string>>(
    () => Object.fromEntries(CENTRE_LIMIT_KEYS.map((k) => [k, c.limits[k] != null ? String(c.limits[k]) : ''])) as Record<CentreLimitKey, string>,
  );
  const a = useAction();
  const cErr = commissionError(price, share);
  const limits = limitsPatch(lim);
  const platformShare = Number(price) - Number(share);
  return (
    <Card mode="outlined">
      <Card.Title title={t('platform.commission_limits')} />
      <Card.Content style={{ gap: 8 }}>
        <Row>
          <TextInput testID="pass-price" style={{ flex: 1 }} mode="outlined" label={t('platform.pass_price')} value={price} onChangeText={setPrice} keyboardType="number-pad" />
          <TextInput testID="centre-share" style={{ flex: 1 }} mode="outlined" label={t('platform.centre_share')} value={share} onChangeText={setShare} keyboardType="number-pad" />
        </Row>
        {cErr ? <HelperText type="error">{t(cErr)}</HelperText> : <HelperText type="info">{t('platform.platform_share', { amount: formatXAF(platformShare) })}</HelperText>}
        <HelperText type="info">{t('plan.centre_limits_hint')}</HelperText>
        <Row>
          {CENTRE_LIMIT_KEYS.map((k) => (
            <TextInput
              key={k}
              testID={k === 'max_students' ? 'max-students' : `limit-${k}`}
              style={{ flex: 1, minWidth: 120 }}
              mode="outlined"
              label={t(`plan.limit.${k}`)}
              value={lim[k]}
              onChangeText={(v) => setLim((x) => ({ ...x, [k]: v }))}
              keyboardType="number-pad"
              placeholder="∞"
            />
          ))}
        </Row>
        {!limits ? <HelperText type="error">{t('platform.errors.limits')}</HelperText> : null}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode="contained-tonal"
          loading={a.busy}
          disabled={a.busy || !!cErr || !limits}
          testID="save-commission"
          onPress={async () => {
            await a.run(() => updateCentre(c.id, { commission_settings: { app_pass_price: Number(price), centre_share: Number(share) }, limits }));
            onSaved();
          }}
        >
          {t('common.save')}
        </Button>
      </Card.Content>
    </Card>
  );
}

function StatusCard({ c, onSaved }: { c: AdminCentre; onSaved: () => void }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const a = useAction();
  const suspended = c.status === 'suspended';
  return (
    <Card mode="outlined">
      <Card.Title title={t('common.status')} right={() => <StatusChip label={t(`platform.status.${c.status}`)} color={CENTRE_STATUS_COLORS[c.status]} />} />
      <Card.Content style={{ gap: 8 }}>
        {suspended ? <Text>{c.status_reason}</Text> : <TextInput testID="suspend-reason" mode="outlined" label={t('platform.suspend_reason')} value={reason} onChangeText={setReason} />}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode={suspended ? 'contained' : 'outlined'}
          icon={suspended ? 'lock-open-variant-outline' : 'lock-outline'}
          loading={a.busy}
          disabled={a.busy || (!suspended && reason.trim().length < 5)}
          testID={suspended ? 'reactivate-centre' : 'suspend-centre'}
          onPress={async () => {
            await a.run(() => setCentreStatus(c.id, suspended ? 'active' : 'suspended', reason));
            setReason('');
            onSaved();
          }}
        >
          {suspended ? t('platform.reactivate') : t('platform.suspend')}
        </Button>
      </Card.Content>
    </Card>
  );
}

/** Support view: KPIs + staff, behind a logged reason. */
function SupportView({ centreId }: { centreId: string }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState<CentreDetail | null>(null);
  const a = useAction();
  const load = async () => {
    const d = await a.run(() => getCentreDetail(centreId, reason.trim()));
    if (d) setDetail(d);
  };
  if (!detail) {
    return (
      <Card mode="outlined">
        <Card.Title title={t('platform.support_view')} subtitle={t('platform.support_hint')} subtitleNumberOfLines={3} />
        <Card.Content style={{ gap: 8 }}>
          <TextInput testID="support-reason" mode="outlined" label={t('platform.support_reason')} value={reason} onChangeText={setReason} />
          {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
          <Button mode="outlined" icon="eye-outline" disabled={a.busy || reason.trim().length < 5} loading={a.busy} onPress={() => void load()} testID="open-support">
            {t('platform.open_support')}
          </Button>
        </Card.Content>
      </Card>
    );
  }
  const k = detail.kpis;
  return (
    <>
      <SectionTitle>{t('platform.support_view')}</SectionTitle>
      <StatGrid>
        <StatCard testID="detail-students" icon="account-group" label={t('platform.students')} value={k.students} />
        <StatCard icon="google-classroom" label={t('platform.classes')} value={k.classes} />
        <StatCard icon="cash" label={t('platform.income_month')} value={formatXAF(k.income_month)} />
        <StatCard icon="cash-clock" tone="warn" label={t('dashboard.unpaid')} value={formatXAF(k.unpaid_total)} />
        <StatCard icon="hand-coin" tone="good" label={t('platform.commission_month')} value={formatXAF(k.platform_commission_month)} />
        <StatCard icon="ticket-confirmation-outline" label={t('platform.active_passes')} value={k.active_passes} />
        <StatCard icon="robot-outline" label={t('platform.ai_30d')} value={`$${k.ai_cost_30d}`} />
        <StatCard icon="alert-circle-outline" tone={k.open_events ? 'bad' : undefined} label={t('platform.open_events')} value={k.open_events} />
      </StatGrid>
      <BarList items={detail.income_by_month.map((m) => ({ label: monthLabel(m.month), value: Number(m.amount) }))} />
      <SectionTitle>{t('staff.title')}</SectionTitle>
      {detail.members.map((m) => (
        <List.Item
          key={m.membership_id}
          testID={`member-${m.membership_id}`}
          title={m.name}
          description={[t(`roles.${m.role}`), m.phone, m.email].filter(Boolean).join(' · ')}
          right={() => (
            <Row>
              <StatusChip label={t(`staff.status.${m.status}`)} color={m.status === 'active' ? '#0F9D58' : '#C62828'} />
              {m.role !== 'owner' ? (
                <Button
                  compact
                  disabled={a.busy}
                  onPress={async () => {
                    await a.run(() => setMembershipStatus(m.membership_id, m.status === 'active' ? 'suspended' : 'active', reason.trim()));
                    await load();
                  }}
                >
                  {m.status === 'active' ? t('staff.suspend') : t('staff.activate')}
                </Button>
              ) : null}
            </Row>
          )}
        />
      ))}
      {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
    </>
  );
}

const TABS = ['overview', 'data', 'people', 'plan', 'support'] as const;
type Tab = (typeof TABS)[number];

/** Overview: what matters about this centre at a glance. */
function Overview({ c, org, billing }: { c: AdminCentre; org?: AdminOrganisation; billing: boolean }) {
  const { t } = useTranslation();
  const usage = useAsync(() => centreUsage(c.id), [c.id]);
  const alerts = centreAlerts(c);
  const others = org?.centres.filter((x) => x.id !== c.id) ?? [];
  return (
    <>
      {alerts.length ? (
        <Row>
          {alerts.map((x) => <StatusChip key={x} label={t(`platform.alert.${x}`)} color={ALERT_COLORS[x]} />)}
        </Row>
      ) : null}
      <StatGrid>
        {CENTRE_LIMIT_KEYS.map((k) => {
          const u = usage.data?.[k];
          return <StatCard key={k} label={t(`plan.usage.${k}`)} value={u ? `${u.used}${u.limit != null ? ` / ${u.limit}` : ''}` : '…'} tone={u && u.limit != null && u.used >= u.limit ? 'bad' : undefined} testID={`usage-${k}`} />;
        })}
        {billing ? <StatCard icon="cash" label={t('platform.income_month')} value={formatXAF(c.income_month)} /> : null}
        {billing ? <StatCard icon="hand-coin" tone="good" label={t('platform.commission_month')} value={formatXAF(c.platform_commission_month)} /> : null}
      </StatGrid>
      <Panel title={t('platform.facts')} icon="information-outline">
        {(
          [
            [t('plan.plan'), `${c.plan?.name ?? '–'} · ${c.plan_until ? t('plan.until', { date: formatDate(c.plan_until) }) : t('plan.open_ended')}`],
            [t('people.responsibles'), c.owners.map((o) => `${o.name} (${t(`people.kind.${o.kind ?? 'owner'}`)})`).join(', ') || t('platform.no_owner')],
            [t('org.network'), org ? `${org.name}${c.is_headquarters ? ` · ${t('org.headquarters')}` : ''}` : t('org.independent')],
            [t('centre.place'), [c.contact.address, c.details?.district, c.city, c.details?.region, c.details?.country].filter(Boolean).join(', ')],
            [t('centre.contact'), [c.contact.phone, c.contact.email, c.details?.website].filter(Boolean).join(' · ') || '–'],
            [t('platform.last_login'), c.last_login_at ? formatDate(c.last_login_at) : '–'],
            [t('platform.created'), formatDate(c.created_at)],
          ] as const
        ).map(([label, value]) => (
          <View key={label} style={styles.fact}>
            <Text variant="bodySmall" style={styles.factLabel}>{label}</Text>
            <Text style={styles.factValue}>{value}</Text>
          </View>
        ))}
      </Panel>
      {others.length ? (
        <Panel title={t('org.other_branches')} icon="sitemap-outline">
          <Row>
            {others.map((x) => <Button key={x.id} compact mode="outlined" onPress={() => router.push(`/platform/centre/${x.id}`)}>{`${x.name} · ${x.city}`}</Button>)}
          </Row>
        </Panel>
      ) : null}
    </>
  );
}

export default function CentreAdminScreen() {
  const { t } = useTranslation();
  const { active } = useAuth();
  const { id, info: initialInfo, tab: initialTab } = useLocalSearchParams<{ id: string; info?: string; tab?: string }>();
  const list = useAsync(() => listAdminCentres(), []);
  const orgs = useAsync(() => adminOrganisations(), []);
  // result of the owner login e-mail; kept here because the owners card remounts after a reload
  const [ownerInfo, setOwnerInfo] = useState<string | null>(initialInfo ?? null);
  const [tab, setTab] = useState<Tab>(TABS.find((x) => x === initialTab) ?? 'overview');
  const c = list.data?.find((x) => x.id === id);
  const org = orgs.data?.find((o) => o.id === c?.organisation_id);
  const may = (r: PlatformRight) => platformMay(active, r);
  const needs: Record<Tab, boolean> = { overview: true, data: may('centres'), people: may('people'), plan: may('centres') || may('billing'), support: may('support') };
  const reload = async () => { await Promise.all([list.reload(), orgs.reload()]); };
  return (
    <Screen testID="centre-admin-screen" refreshing={list.loading} onRefresh={() => void reload()}>
      <Stack.Screen options={{ headerShown: true, title: c?.name ?? t('platform.centre') }} />
      <AsyncView state={list}>
        {() =>
          c ? (
            <>
              <Row>
                <Text variant="headlineSmall">{c.name}</Text>
                <StatusChip label={t(`platform.status.${c.status}`)} color={CENTRE_STATUS_COLORS[c.status]} />
                {org ? <StatusChip label={c.is_headquarters ? `${org.name} · ${t('org.headquarters')}` : org.name} color={palette.brandAccent} /> : null}
              </Row>
              <TabChips tabs={TABS.filter((x) => needs[x]).map((x) => ({ value: x, label: t(`platform.tab.${x}`) }))} value={tab} onChange={setTab} testID="centre-tab" />
              {/* keys remount a card with fresh form values after the server data changed */}
              {tab === 'overview' ? <Overview c={c} org={org} billing={may('billing')} /> : null}
              {tab === 'overview' && may('centres') ? <StatusCard key={`s:${c.status}`} c={c} onSaved={() => void reload()} /> : null}
              {tab === 'data' && needs.data ? (
                <>
                  <MasterData key={`m:${JSON.stringify([c.name, c.city, c.contact, c.details])}`} c={c} onSaved={() => void reload()} />
                  <CentreLanguagesCard centreId={c.id} />
                </>
              ) : null}
              {tab === 'people' && needs.people ? (
                <ResponsiblesCard c={c} org={org} onSaved={reload} info={ownerInfo} setInfo={setOwnerInfo} />
              ) : null}
              {tab === 'plan' && needs.plan ? (
                <>
                  {may('billing') ? (
                    <>
                      <Button mode="outlined" icon="tag-outline" onPress={() => router.push(`/platform/plans?centre=${c.id}`)} testID="centre-plan-open">
                        {`${t('plan.manage_centre')}: ${c.plan?.name ?? '–'}`}
                      </Button>
                      <CommissionAndLimits key={`c:${JSON.stringify([c.commission_settings, c.limits])}`} c={c} onSaved={() => void reload()} />
                    </>
                  ) : null}
                  {may('centres') ? (
                    <>
                      <CentreModulesCard centreId={c.id} billing={may('billing')} />
                      <BranchRightCard centreId={c.id} />
                    </>
                  ) : null}
                </>
              ) : null}
              {tab === 'support' && needs.support ? <SupportView centreId={c.id} /> : null}
            </>
          ) : (
            <Text>{t('platform.no_centres')}</Text>
          )
        }
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fact: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
  factLabel: { width: 160, color: palette.muted },
  factValue: { flex: 1, minWidth: 200 },
});
