import { router, Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, DataTable, HelperText, Icon, List, ProgressBar, Text } from 'react-native-paper';

import { enabledFeatures, FEATURE_KEYS, LIMIT_KEYS, LIMIT_USAGE, type MyPlan, myPlan, TERM_COLORS, termState, usageRatio } from '@/api/plans';
import { useActive } from '@/auth/AuthProvider';
import { PayPlanCard } from '@/features/gaps/PayPlanCard';
import { AsyncView, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

function UsageRow({ label, used, limit, testID }: { label: string; used: number; limit: number | null; testID: string }) {
  const { t } = useTranslation();
  const ratio = usageRatio(used, limit);
  return (
    <View style={styles.usage} testID={testID}>
      <Text variant="bodyMedium">
        {label}: {used} / {limit ?? t('plan.unlimited')}
      </Text>
      {ratio != null ? <ProgressBar progress={ratio} color={ratio >= 0.9 ? '#C62828' : undefined} /> : null}
    </View>
  );
}

function PlanView({ d }: { d: MyPlan }) {
  const { t } = useTranslation();
  const term = termState(d.days_left);
  const mine = enabledFeatures(d.features);
  return (
    <>
      <Card mode="outlined" testID="plan-current">
        <Card.Title
          title={d.plan.name}
          subtitle={d.plan.price_month ? t('plan.per_month', { price: formatXAF(d.plan.price_month) }) : t('plan.free')}
          right={() => (
            <View style={styles.chip}>
              <StatusChip
                label={term === 'open' ? t('plan.open_ended') : term === 'expired' ? t('plan.expired') : t('plan.days_left', { count: d.days_left ?? 0 })}
                color={TERM_COLORS[term]}
              />
            </View>
          )}
        />
        <Card.Content style={styles.gap}>
          {d.plan_until ? (
            <Text variant="bodyMedium" testID="plan-until">
              {t('plan.until', { date: formatDate(d.plan_until) })}
            </Text>
          ) : null}
          {d.expired && d.assigned_plan ? (
            <HelperText type="error" testID="plan-expired">
              {t('plan.expired_hint', { plan: d.assigned_plan.name, fallback: d.plan.name })}
            </HelperText>
          ) : null}
          {term === 'soon' ? (
            <HelperText type="info" testID="plan-soon">
              {t('plan.renew_hint')}
            </HelperText>
          ) : null}
          {LIMIT_KEYS.map((k) => (
            <UsageRow
              key={k}
              label={t(`plan.limit.${k}`)}
              used={d.usage[LIMIT_USAGE[k]] ?? 0}
              limit={d.limits[k] ?? null}
              testID={`plan-usage-${LIMIT_USAGE[k]}`}
            />
          ))}
        </Card.Content>
      </Card>

      <SectionTitle>{t('plan.features')}</SectionTitle>
      <Card mode="outlined">
        {FEATURE_KEYS.map((k) => {
          const on = mine.includes(k);
          return (
            <List.Item
              key={k}
              testID={`plan-feature-${k}${on ? '-on' : '-off'}`}
              title={t(`plan.feature.${k}`)}
              description={t(`plan.feature_hint.${k}`)}
              left={(p) => <List.Icon {...p} icon={on ? 'check-circle' : 'lock-outline'} color={on ? '#0F9D58' : '#9E9E9E'} />}
            />
          );
        })}
      </Card>

      <SectionTitle>{t('plan.compare')}</SectionTitle>
      <Card mode="outlined">
        <DataTable>
          <DataTable.Header>
            <DataTable.Title>{''}</DataTable.Title>
            {d.plans.map((p) => (
              <DataTable.Title key={p.code} numeric>
                {p.name}
              </DataTable.Title>
            ))}
          </DataTable.Header>
          <DataTable.Row>
            <DataTable.Cell>{t('plan.price')}</DataTable.Cell>
            {d.plans.map((p) => (
              <DataTable.Cell key={p.code} numeric>
                {p.price_month ? formatXAF(p.price_month) : t('plan.free')}
              </DataTable.Cell>
            ))}
          </DataTable.Row>
          {LIMIT_KEYS.map((k) => (
            <DataTable.Row key={k}>
              <DataTable.Cell>{t(`plan.limit.${k}`)}</DataTable.Cell>
              {d.plans.map((p) => (
                <DataTable.Cell key={p.code} numeric>
                  {p.limits[k] ?? '∞'}
                </DataTable.Cell>
              ))}
            </DataTable.Row>
          ))}
          {FEATURE_KEYS.map((k) => (
            <DataTable.Row key={k}>
              <DataTable.Cell>{t(`plan.feature.${k}`)}</DataTable.Cell>
              {d.plans.map((p) => (
                <DataTable.Cell key={p.code} numeric>
                  <Icon source={p.features[k] ? 'check' : 'minus'} size={18} color={p.features[k] ? '#0F9D58' : '#9E9E9E'} />
                </DataTable.Cell>
              ))}
            </DataTable.Row>
          ))}
        </DataTable>
      </Card>
      <Text variant="bodySmall">{t('plan.upgrade_hint')}</Text>
      <Button mode="outlined" icon="lifebuoy" onPress={() => router.push('/support')} testID="plan-support">{t('support.contact')}</Button>

      {d.payments.length ? (
        <>
          <SectionTitle>{t('plan.payments')}</SectionTitle>
          <Card mode="outlined">
            {d.payments.map((p) => (
              <List.Item
                key={p.id}
                testID={`plan-payment-${p.id}`}
                title={`${formatXAF(p.amount)} · ${p.plan}`}
                description={`${formatDate(p.period_start)} – ${formatDate(p.period_end)} · ${t(`plan.method.${p.method}`, { defaultValue: p.method })}${p.reference ? ` · ${p.reference}` : ''}`}
                left={(pr) => <List.Icon {...pr} icon="receipt-text-outline" />}
              />
            ))}
          </Card>
        </>
      ) : null}
    </>
  );
}

/** Owner / front desk: "My plan" with term, limits, features, comparison and payments. */
export default function PlanScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const plan = useAsync(() => myPlan(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="plan-screen" refreshing={plan.loading} onRefresh={plan.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('plan.title') }} />
      <AsyncView state={plan}>
        {(d) => (
          <>
            {role === 'owner' && centreId ? <PayPlanCard centreId={centreId} currentCode={d.plan.code} onPaid={() => void plan.reload()} /> : null}
            <PlanView d={d} />
          </>
        )}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({ gap: { gap: 8 }, usage: { gap: 4 }, chip: { marginRight: 12 } });
