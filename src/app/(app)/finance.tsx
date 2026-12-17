import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, List, SegmentedButtons, Text } from 'react-native-paper';

import { getOverdueList, getOwnerDashboard, listPayments } from '@/api/finance';
import { useActive } from '@/auth/AuthProvider';
import { BarList } from '@/components/finance';
import { AsyncView, EmptyState, Screen, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { formatDate, formatXAF } from '@/lib/format';
import { openUrl } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';

export default function FinanceTab() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const isOwner = role === 'owner';
  const [view, setView] = useState<'overdue' | 'payments' | 'summary'>('overdue');
  const overdue = useAsync(() => getOverdueList(centreId!), [centreId], !!centreId && view === 'overdue');
  const payments = useAsync(() => listPayments(centreId!), [centreId], !!centreId && view === 'payments');
  const summary = useAsync(() => getOwnerDashboard(centreId!), [centreId], !!centreId && isOwner && view === 'summary');

  const buttons = [
    { value: 'overdue', label: t('finance.overdue_list'), testID: 'finance-overdue' },
    { value: 'payments', label: t('finance.recent_payments'), testID: 'finance-payments' },
    ...(isOwner ? [{ value: 'summary', label: t('dashboard.title'), testID: 'finance-summary' }] : []),
  ];

  return (
    <Screen testID="finance-screen">
      <SegmentedButtons value={view} onValueChange={(v) => setView(v as typeof view)} buttons={buttons} />
      {view === 'overdue' ? (
        <AsyncView state={overdue}>
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState title={t('finance.no_overdue')} icon="check-circle-outline" />
            ) : (
              <>
                <Text variant="bodyMedium">
                  {rows.length} · {formatXAF(rows.reduce((s, r) => s + r.overdue_amount, 0))}
                </Text>
                {rows.map((r) => (
                  <List.Item
                    key={r.student_id}
                    testID="overdue-row"
                    title={`${r.full_name} · ${formatXAF(r.overdue_amount)}`}
                    description={`${r.classes ?? ''} · ${t('finance.days_late', { count: r.days_overdue })} · ${r.phone ?? ''}`}
                    onPress={() => router.push(`/student/${r.student_id}`)}
                    right={() =>
                      r.whatsapp_url ? (
                        <Button testID="whatsapp-remind" icon="whatsapp" mode="contained-tonal" compact onPress={() => void openUrl(r.whatsapp_url!)}>
                          {t('finance.remind')}
                        </Button>
                      ) : null
                    }
                  />
                ))}
              </>
            )
          }
        </AsyncView>
      ) : null}
      {view === 'payments' ? (
        <AsyncView state={payments}>
          {(rows) => (
            <>
              {rows.map((p) => (
                <List.Item
                  key={p.id}
                  title={`${p.student?.full_name ?? ''} · ${formatXAF(p.amount)}`}
                  description={`${formatDate(p.paid_at)} · ${t(`payment.method_${p.method}`, { defaultValue: p.method })} · ${p.fee?.label ?? p.purpose}`}
                  left={(pp) => <List.Icon {...pp} icon="cash-check" />}
                  onPress={() => router.push(`/student/${p.student_id}`)}
                />
              ))}
            </>
          )}
        </AsyncView>
      ) : null}
      {view === 'summary' && isOwner ? (
        <AsyncView state={summary}>
          {(d) => (
            <>
              <StatGrid>
                <StatCard label={t('dashboard.income_month')} value={formatXAF(d.income_month)} tone="good" />
                <StatCard label={t('dashboard.income_prev')} value={formatXAF(d.income_prev_month)} />
                <StatCard label={t('dashboard.unpaid')} value={formatXAF(d.unpaid_total)} tone="warn" />
                <StatCard label={t('dashboard.overdue')} value={formatXAF(d.overdue_total)} tone="bad" />
              </StatGrid>
              <SectionTitle>{t('dashboard.income_by_level')}</SectionTitle>
              <BarList items={d.income_by_level.map((l) => ({ label: l.level, value: Number(l.amount) }))} />
              <SectionTitle>{t('finance.by_method')}</SectionTitle>
              <BarList items={Object.entries(d.income_by_method).map(([k, v]) => ({ label: t(`payment.method_${k}`, { defaultValue: k }), value: Number(v) }))} />
            </>
          )}
        </AsyncView>
      ) : null}
    </Screen>
  );
}
