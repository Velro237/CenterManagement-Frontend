import { router, useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { getOwnerDashboard } from '@/api/finance';
import { useActive, useAuth } from '@/auth/AuthProvider';
import { BarList } from '@/components/finance';
import { ActionTile, AsyncView, Hero, Panel, Screen, StatCard, StatGrid, TileGrid } from '@/components/ui';
import { NewBranchCard } from '@/features/org/NewBranchCard';
import { OrgBanner } from '@/features/org/OrgBanner';
import { DeskTasksCard } from '@/features/parents/DeskTasksCard';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function OwnerHome() {
  const { t } = useTranslation();
  const { centreId, membership } = useActive();
  const { profile } = useAuth();
  const state = useAsync(() => getOwnerDashboard(centreId!), [centreId], !!centreId);
  useReloadOnReturn(state.reload, useFocusEffect);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="owner-dashboard">
      <AsyncView state={state}>
        {(d) => (
          <>
            <Hero
              title={t('student.hello', { name: profile?.full_name?.split(' ')[0] ?? '' })}
              subtitle={[membership?.centre_name, formatDate(new Date())].filter(Boolean).join(' · ')}
              name={profile?.full_name}
            />
            <OrgBanner />
            <NewBranchCard />
            <DeskTasksCard />
            <TileGrid>
              <ActionTile icon="cash-register" label={t('dashboard.desk_tools')} onPress={() => router.push('/till')} />
              <ActionTile icon="calendar-clock" label={t('dashboard.teaching_tools')} onPress={() => router.push('/timetable')} />
              <ActionTile icon="tag-multiple-outline" testID="owner-prices" label={t('prices.open')} onPress={() => router.push('/level-prices')} />
            </TileGrid>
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
            <TileGrid>
              <ActionTile primary icon="account-plus" label={t('students.new')} onPress={() => router.push('/student/new')} />
              <ActionTile index={2} icon="google-classroom" testID="owner-new-class" label={t('classes.new')} onPress={() => router.push('/class/new')} />
              <ActionTile index={5} icon="calendar-start" testID="owner-intakes" label={t('intake.title')} onPress={() => router.push('/intakes')} />
              <ActionTile index={4} icon="account-tie" testID="owner-staff" label={t('staff.title')} onPress={() => router.push('/staff')} />
              <ActionTile index={3} icon="alert" label={`${t('finance.overdue_list')} (${d.overdue_students})`} onPress={() => router.push('/finance')} />
              <ActionTile index={1} icon="monitor-dashboard" testID="owner-director-view" label={t('director.title')} onPress={() => router.push('/director')} />
              <ActionTile index={2} icon="chart-box-outline" testID="owner-revenue" label={t('revenue.open')} onPress={() => router.push('/revenue')} />
            </TileGrid>
            <Panel title={t('dashboard.income_by_month')} icon="chart-bar">
              <BarList items={d.income_by_month.map((m) => ({ label: MONTHS[Number(m.month.slice(5, 7)) - 1], value: Number(m.amount) }))} />
            </Panel>
            <Panel title={t('dashboard.income_by_level')} icon="layers-outline">
              <BarList items={d.income_by_level.map((l) => ({ label: l.level, value: Number(l.amount) }))} />
            </Panel>
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
