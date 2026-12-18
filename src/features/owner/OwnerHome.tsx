import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from 'react-native-paper';

import { getOwnerDashboard } from '@/api/finance';
import { useActive } from '@/auth/AuthProvider';
import { BarList } from '@/components/finance';
import { AsyncView, Row, Screen, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { OrgBanner } from '@/features/org/OrgBanner';
import { DeskTasksCard } from '@/features/parents/DeskTasksCard';
import { formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function OwnerHome() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const state = useAsync(() => getOwnerDashboard(centreId!), [centreId], !!centreId);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="owner-dashboard">
      <AsyncView state={state}>
        {(d) => (
          <>
            <OrgBanner />
            <DeskTasksCard />
            <StatGrid>
              <StatCard testID="stat-active" icon="account-group" label={t('dashboard.active_students')} value={d.active_students} />
              <StatCard icon="account-plus" label={t('dashboard.new_signups')} value={d.new_signups_month} />
              <StatCard testID="stat-income" icon="cash" tone="good" label={t('dashboard.income_month')} value={formatXAF(d.income_month)} />
              <StatCard icon="cash-clock" tone="warn" label={t('dashboard.unpaid')} value={formatXAF(d.unpaid_total)} />
              <StatCard icon="alert-circle" tone="bad" label={t('dashboard.overdue')} value={formatXAF(d.overdue_total)} />
              <StatCard
                icon="calendar-check"
                label={t('dashboard.attendance_rate')}
                value={d.attendance_rate_30d != null ? `${d.attendance_rate_30d} %` : '–'}
              />
              <StatCard icon="trophy" label={t('dashboard.pass_rate')} value={d.pass_rate != null ? `${d.pass_rate} %` : '–'} />
              <StatCard icon="hand-coin" label={t('dashboard.commission')} value={formatXAF(d.app_pass_commission_month)} />
            </StatGrid>
            <Row>
              <Button mode="contained" icon="account-plus" onPress={() => router.push('/student/new')}>
                {t('students.new')}
              </Button>
              <Button mode="outlined" icon="alert" onPress={() => router.push('/finance')}>
                {t('finance.overdue_list')} ({d.overdue_students})
              </Button>
              <Button mode="outlined" icon="monitor-dashboard" testID="owner-director-view" onPress={() => router.push('/director')}>
                {t('director.title')}
              </Button>
            </Row>
            <Card mode="outlined">
              <Card.Title title={t('dashboard.income_by_month')} />
              <Card.Content>
                <BarList items={d.income_by_month.map((m) => ({ label: MONTHS[Number(m.month.slice(5, 7)) - 1], value: Number(m.amount) }))} />
              </Card.Content>
            </Card>
            <SectionTitle>{t('dashboard.income_by_level')}</SectionTitle>
            <BarList items={d.income_by_level.map((l) => ({ label: l.level, value: Number(l.amount) }))} />
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
