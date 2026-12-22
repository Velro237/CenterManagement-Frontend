import { router, useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { getFrontDeskDashboard } from '@/api/finance';
import { useActive, useAuth, useModule } from '@/auth/AuthProvider';
import { ActionTile, AsyncView, Hero, Screen, SectionTitle, StatCard, StatGrid, TileGrid } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { DeskTasksCard } from '@/features/parents/DeskTasksCard';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { useRights } from '@/features/staff/useRights';

export function FrontDeskHome() {
  const { t } = useTranslation();
  const { centreId, membership } = useActive();
  const { profile } = useAuth();
  const rights = useRights();
  const deskPay = useModule('front_desk_payments');
  const state = useAsync(() => getFrontDeskDashboard(centreId!), [centreId], !!centreId);
  useReloadOnReturn(state.reload, useFocusEffect);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="frontdesk-dashboard">
      <Hero
        title={t('student.hello', { name: profile?.full_name?.split(' ')[0] ?? '' })}
        subtitle={[membership?.centre_name, formatDate(new Date())].filter(Boolean).join(' · ')}
        name={profile?.full_name}
      />
      <SectionTitle>{t('dashboard.quick_actions')}</SectionTitle>
      <TileGrid>
        {rights.students ? <ActionTile primary icon="account-plus" label={t('students.new')} onPress={() => router.push('/student/new')} /> : null}
        <ActionTile index={5} icon="calendar-start" testID="desk-intakes" label={t('intake.title')} onPress={() => router.push('/intakes')} />
        {deskPay && rights.payments ? <ActionTile index={2} icon="cash-plus" label={t('payment.title')} onPress={() => router.push('/students')} /> : null}
      </TileGrid>
      <TileGrid>
        <ActionTile icon="magnify" label={t('students.title')} onPress={() => router.push('/students')} />
        <ActionTile icon="calendar-clock" label={t('dashboard.teaching_tools')} onPress={() => router.push('/timetable')} />
        {deskPay && rights.finance ? <ActionTile icon="cash-register" label={t('dashboard.desk_tools')} onPress={() => router.push('/till')} /> : null}
        {rights.rooms ? <ActionTile icon="door" label={t('sched.rooms_title')} onPress={() => router.push('/rooms')} /> : null}
      </TileGrid>
      <DeskTasksCard />
      <AsyncView state={state}>
        {(d) => (
          <StatGrid>
            <StatCard icon="account-group" label={t('dashboard.active_students')} value={d.active_students} />
            <StatCard icon="account-plus" label={t('dashboard.new_enrolments')} value={d.new_enrolments_month} />
            {rights.finance ? <StatCard icon="alert-circle" tone="bad" label={t('dashboard.overdue_students')} value={d.overdue_students} /> : null}
            {rights.finance ? <StatCard icon="cash-check" tone="good" label={t('dashboard.payments_today')} value={d.payments_today} /> : null}
            <StatCard icon="calendar-today" label={t('dashboard.sessions_today')} value={d.sessions_today} />
            <StatCard icon="certificate" label={t('dashboard.pending_certificates')} value={d.pending_certificates} />
          </StatGrid>
        )}
      </AsyncView>
    </Screen>
  );
}
