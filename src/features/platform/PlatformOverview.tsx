import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from 'react-native-paper';

import { getPlatformOverview } from '@/api/admin';
import { BarList } from '@/components/finance';
import { AsyncView, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { monthLabel } from '@/features/polish/BarChart';
import { formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Super admin: platform KPIs over all centres (aggregates only). */
export function PlatformOverview() {
  const { t } = useTranslation();
  const o = useAsync(() => getPlatformOverview(), []);
  return (
    <>
      <SectionTitle>{t('platform.overview')}</SectionTitle>
      <AsyncView state={o}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard testID="platform-centres" icon="domain" label={t('platform.centres_active')} value={d.centres_active} />
              <StatCard icon="lock-outline" tone={d.centres_suspended ? 'warn' : undefined} label={t('platform.centres_suspended')} value={d.centres_suspended} />
              <StatCard icon="account-group" label={t('platform.students')} value={d.students} />
              <StatCard icon="badge-account-horizontal-outline" label={t('platform.staff')} value={d.staff} />
              {!d.restricted ? <StatCard icon="cash" label={t('platform.income_month')} value={formatXAF(d.income_month)} /> : null}
              {!d.restricted ? <StatCard testID="platform-commission" icon="hand-coin" tone="good" label={t('platform.commission_month')} value={formatXAF(d.platform_commission_month)} /> : null}
              <StatCard icon="ticket-confirmation-outline" label={t('platform.active_passes')} value={d.active_passes} />
              <StatCard icon="robot-outline" label={t('platform.ai_30d')} value={`$${d.ai_cost_30d}`} />
            </StatGrid>
            {!d.restricted ? (
            <Card mode="outlined">
              <Card.Title title={t('platform.commission_by_month')} />
              <Card.Content>
                <BarList items={d.commission_by_month.map((m) => ({ label: monthLabel(m.month), value: Number(m.amount) }))} />
              </Card.Content>
            </Card>
            ) : null}
          </>
        )}
      </AsyncView>
    </>
  );
}
