import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'react-native-paper';

import { getFrontDeskDashboard } from '@/api/finance';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { DeskTasksCard } from '@/features/parents/DeskTasksCard';
import { useAsync } from '@/lib/useAsync';

export function FrontDeskHome() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const state = useAsync(() => getFrontDeskDashboard(centreId!), [centreId], !!centreId);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="frontdesk-dashboard">
      <SectionTitle>{t('dashboard.quick_actions')}</SectionTitle>
      <Row>
        <Button mode="contained" icon="account-plus" onPress={() => router.push('/student/new')}>
          {t('students.new')}
        </Button>
        <Button mode="outlined" icon="cash-plus" onPress={() => router.push('/students')}>
          {t('payment.title')}
        </Button>
      </Row>
      <DeskTasksCard />
      <AsyncView state={state}>
        {(d) => (
          <StatGrid>
            <StatCard icon="account-group" label={t('dashboard.active_students')} value={d.active_students} />
            <StatCard icon="account-plus" label={t('dashboard.new_enrolments')} value={d.new_enrolments_month} />
            <StatCard icon="alert-circle" tone="bad" label={t('dashboard.overdue_students')} value={d.overdue_students} />
            <StatCard icon="cash-check" tone="good" label={t('dashboard.payments_today')} value={d.payments_today} />
            <StatCard icon="calendar-today" label={t('dashboard.sessions_today')} value={d.sessions_today} />
            <StatCard icon="certificate" label={t('dashboard.pending_certificates')} value={d.pending_certificates} />
          </StatGrid>
        )}
      </AsyncView>
    </Screen>
  );
}
