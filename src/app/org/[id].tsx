import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Button, Card, Checkbox, HelperText, IconButton, List, Text, TextInput } from 'react-native-paper';

import {
  type BranchKpis,
  branchMembershipId,
  growthPct,
  orgOverview,
  type PersonInput,
  personValid,
  removeBranchManager,
  setBranchManager,
  shareOf,
} from '@/api/orgs';
import { useAuth } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { NetworkShareCard } from '@/features/gaps/NetworkShareCard';
import { useAction } from '@/features/platform/useAction';
import { formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

function ManagerForm({ centreId, onSaved }: { centreId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState<PersonInput>({ full_name: '', phone: '', email: '' });
  const [replace, setReplace] = useState(false);
  const a = useAction();
  return (
    <>
      <TextInput
        mode="outlined"
        dense
        label={t('common.name')}
        value={f.full_name}
        onChangeText={(v) => setF((x) => ({ ...x, full_name: v }))}
        testID={`mgr-name-${centreId}`}
      />
      <Row>
        <TextInput
          style={styles.flex}
          mode="outlined"
          dense
          label={t('common.phone')}
          value={f.phone}
          onChangeText={(v) => setF((x) => ({ ...x, phone: v }))}
          keyboardType="phone-pad"
          testID={`mgr-phone-${centreId}`}
        />
        <TextInput
          style={styles.flex}
          mode="outlined"
          dense
          label={t('common.email')}
          value={f.email}
          onChangeText={(v) => setF((x) => ({ ...x, email: v }))}
          autoCapitalize="none"
          testID={`mgr-email-${centreId}`}
        />
      </Row>
      <Checkbox.Item
        label={t('org.replace_managers')}
        status={replace ? 'checked' : 'unchecked'}
        onPress={() => setReplace(!replace)}
        testID={`mgr-replace-${centreId}`}
      />
      {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      <Button
        mode="contained-tonal"
        icon="account-tie"
        disabled={a.busy || !personValid(f)}
        loading={a.busy}
        testID={`mgr-save-${centreId}`}
        onPress={() =>
          void a
            .run(() => setBranchManager(centreId, f, replace))
            .then((id) => {
              if (!id) return;
              setF({ full_name: '', phone: '', email: '' });
              onSaved();
            })
        }
      >
        {t('org.add_manager')}
      </Button>
    </>
  );
}

function BranchCard({ b, total, onSaved }: { b: BranchKpis; total: number; onSaved: () => void }) {
  const { t } = useTranslation();
  const { memberships, setActive } = useAuth();
  const [adding, setAdding] = useState(false);
  const a = useAction();
  const growth = growthPct(Number(b.income_month), Number(b.income_prev_month));
  const switchId = branchMembershipId(memberships, b.id);
  return (
    <Card mode="outlined" testID={`branch-${b.id}`}>
      <Card.Title
        title={b.name}
        subtitle={`${b.city} · ${t('org.income_share', { pct: shareOf(Number(b.income_month), total) })}`}
        right={() => (b.status === 'suspended' ? <StatusChip label={t('platform.status.suspended')} color="#B3261E" /> : null)}
      />
      <Card.Content style={styles.gap}>
        <StatGrid>
          <StatCard icon="account-group" label={t('dashboard.active_students')} value={b.active_students} testID={`branch-students-${b.id}`} />
          <StatCard
            icon="cash"
            tone="good"
            label={t('dashboard.income_month')}
            value={`${formatXAF(b.income_month)}${growth != null ? ` (${growth > 0 ? '+' : ''}${growth} %)` : ''}`}
            testID={`branch-income-${b.id}`}
          />
          <StatCard icon="alert-circle" tone="bad" label={t('dashboard.overdue')} value={formatXAF(b.overdue_total)} />
          <StatCard icon="calendar-check" label={t('dashboard.attendance_rate')} value={b.attendance_rate_30d != null ? `${b.attendance_rate_30d} %` : '–'} />
          <StatCard icon="trophy" label={t('dashboard.pass_rate')} value={b.pass_rate != null ? `${b.pass_rate} %` : '–'} />
          <StatCard icon="google-classroom" label={t('org.classes_teachers')} value={`${b.active_classes} / ${b.teachers}`} />
        </StatGrid>
        <Text variant="titleSmall">{t('org.managers')}</Text>
        {b.managers.length === 0 ? <Text>{t('org.no_manager')}</Text> : null}
        {b.managers.map((m) => (
          <List.Item
            key={m.membership_id}
            title={m.name}
            description={[m.phone, m.email, m.has_account ? null : t('staff.no_account')].filter(Boolean).join(' · ')}
            left={(p) => <List.Icon {...p} icon="account-tie" />}
            testID={`manager-${m.membership_id}`}
            right={() =>
              b.managers.length > 1 ? (
                <IconButton
                  icon="account-remove"
                  onPress={() => void a.run(() => removeBranchManager(m.membership_id)).then(onSaved)}
                  testID={`manager-remove-${m.membership_id}`}
                />
              ) : null
            }
          />
        ))}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        {adding ? (
          <ManagerForm
            centreId={b.id}
            onSaved={() => {
              setAdding(false);
              onSaved();
            }}
          />
        ) : null}
      </Card.Content>
      <Card.Actions>
        {!adding ? (
          <Button icon="account-plus" onPress={() => setAdding(true)} testID={`mgr-add-${b.id}`}>
            {t('org.add_manager')}
          </Button>
        ) : null}
        {switchId ? (
          <Button
            mode="contained"
            icon="swap-horizontal"
            testID={`branch-switch-${b.id}`}
            onPress={async () => {
              await setActive(switchId);
              // back to the home tab underneath (it reloads for the new branch)
              if (router.canGoBack()) router.back();
              else router.replace('/home');
            }}
          >
            {t('org.open_branch')}
          </Button>
        ) : null}
      </Card.Actions>
    </Card>
  );
}

export default function OrgOverviewScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => orgOverview(id!), [id], !!id);
  return (
    <Screen testID="org-overview" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: state.data?.organisation.name ?? t('org.overview') }} />
      <AsyncView state={state}>
        {(o) => {
          const growth = growthPct(Number(o.totals.income_month), Number(o.totals.income_prev_month));
          return (
            <>
              <SectionTitle>{t('org.totals', { count: o.totals.branches })}</SectionTitle>
              <StatGrid>
                <StatCard icon="account-group" label={t('dashboard.active_students')} value={o.totals.active_students} testID="org-total-students" />
                <StatCard
                  icon="cash"
                  tone="good"
                  label={t('dashboard.income_month')}
                  value={`${formatXAF(o.totals.income_month)}${growth != null ? ` (${growth > 0 ? '+' : ''}${growth} %)` : ''}`}
                  testID="org-total-income"
                />
                <StatCard icon="cash-clock" tone="warn" label={t('dashboard.unpaid')} value={formatXAF(o.totals.unpaid_total)} />
                <StatCard
                  icon="alert-circle"
                  tone="bad"
                  label={t('dashboard.overdue')}
                  value={`${formatXAF(o.totals.overdue_total)} (${o.totals.overdue_students})`}
                />
                <StatCard icon="account-plus" label={t('dashboard.new_enrolments')} value={o.totals.new_enrolments_month} />
                <StatCard icon="google-classroom" label={t('org.classes_teachers')} value={`${o.totals.active_classes} / ${o.totals.teachers}`} />
              </StatGrid>
              <SectionTitle>{t('org.branches_title')}</SectionTitle>
              {o.branches.map((b) => (
                <BranchCard key={b.id} b={b} total={Number(o.totals.income_month)} onSaved={state.reload} />
              ))}
              {o.branches.length > 1 ? <NetworkShareCard orgId={id!} branches={o.branches.map((b) => ({ id: b.id, name: b.name }))} /> : null}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 }, gap: { gap: 8 } });
