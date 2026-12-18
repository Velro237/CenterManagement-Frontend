import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, List } from 'react-native-paper';

import { useAuth, useFeature, useModule, useSetting } from '@/auth/AuthProvider';
import { Screen, SectionTitle } from '@/components/ui';
import { APP_NAME } from '@/config';
import { LanguagePicker } from '@/features/common/LanguagePicker';
import { RoleSwitcher } from '@/features/common/RoleSwitcher';

export default function MoreTab() {
  const { t } = useTranslation();
  const { profile, active, signOut } = useAuth();
  const hasStats = useFeature('stats');
  const hasPayroll = useFeature('payroll');
  const parents = useModule('parents');
  const parentsPolicy = useSetting<string>('parents', 'none');
  const absenceThreshold = useSetting<number | null>('absence_alert_count', null);
  const assessOn = useModule('assessment_plan');
  const textbooksOn = useModule('textbooks');
  const casesOn = useModule('contracts');
  const useRooms = useSetting<boolean>('use_rooms', false);
  const scheduleType = useSetting<string>('schedule_type', 'single_class');
  const planning = useRooms || scheduleType === 'batches';
  return (
    <Screen testID="more-screen">
      <List.Item
        title={profile?.full_name}
        description={[profile?.phone, profile?.email].filter(Boolean).join(' · ')}
        left={(p) => <List.Icon {...p} icon="account-circle" />}
      />
      <List.Item
        title={t('more.current_role')}
        description={`${active ? t(`roles.${active.role}`) : ''}${active?.centre_name ? ` · ${active.centre_name}` : ''}`}
        left={(p) => <List.Icon {...p} icon="badge-account-horizontal-outline" />}
      />
      <List.Item
        testID="more-notifications"
        title={t('notif.title')}
        left={(p) => <List.Icon {...p} icon="bell-outline" />}
        onPress={() => router.push('/notifications')}
      />
      <List.Item
        testID="more-notify-settings"
        title={t('notify.settings_title')}
        left={(p) => <List.Icon {...p} icon="bell-cog-outline" />}
        onPress={() => router.push('/notification-settings')}
      />
      {active?.role === 'owner' || active?.role === 'front_desk' ? (
        <>
          <List.Item
            testID="more-notify-log"
            title={t('notify.log_title')}
            left={(p) => <List.Icon {...p} icon="send-check-outline" />}
            onPress={() => router.push('/notification-log')}
          />
          <List.Item
            testID="more-notify-templates"
            title={t('notify.templates_title')}
            left={(p) => <List.Icon {...p} icon="text-box-edit-outline" />}
            onPress={() => router.push('/notification-templates')}
          />
        </>
      ) : null}
      {active?.role === 'owner' || active?.role === 'teacher' ? (
        <List.Item
          testID="more-content"
          title={t('content.title_centre')}
          left={(p) => <List.Icon {...p} icon="bookshelf" />}
          onPress={() => router.push('/content')}
        />
      ) : null}
      {casesOn && (active?.role === 'owner' || active?.role === 'front_desk') ? (
        <List.Item
          testID="more-cases"
          title={t('cases.title')}
          left={(p) => <List.Icon {...p} icon="briefcase-outline" />}
          onPress={() => router.push('/cases')}
        />
      ) : null}
      {textbooksOn && active && ['owner', 'front_desk', 'teacher'].includes(active.role) ? (
        <List.Item
          testID="more-textbooks"
          title={t('textbooks.title')}
          left={(p) => <List.Icon {...p} icon="book-open-variant" />}
          onPress={() => router.push('/textbooks')}
        />
      ) : null}
      {planning && active && ['owner', 'front_desk', 'teacher', 'tutor'].includes(active.role) ? (
        <List.Item
          testID="more-timetable"
          title={t('sched.timetable')}
          left={(p) => <List.Icon {...p} icon="calendar-week" />}
          onPress={() => router.push('/timetable')}
        />
      ) : null}
      {planning && (active?.role === 'owner' || active?.role === 'front_desk') ? (
        <List.Item testID="more-rooms" title={t('sched.rooms_title')} left={(p) => <List.Icon {...p} icon="door" />} onPress={() => router.push('/rooms')} />
      ) : null}
      {active?.role === 'owner' && assessOn ? (
        <List.Item
          testID="more-assessment-plan"
          title={t('assess.plan_title')}
          left={(p) => <List.Icon {...p} icon="clipboard-list-outline" />}
          onPress={() => router.push('/assessment-plan')}
        />
      ) : null}
      {(active?.role === 'owner' || active?.role === 'front_desk') && (parents || absenceThreshold != null) ? (
        <List.Item
          testID="more-desk-tasks"
          title={t('desk.title')}
          left={(p) => <List.Icon {...p} icon="clipboard-account-outline" />}
          onPress={() => router.push('/desk-tasks')}
        />
      ) : null}
      {active?.role === 'student' && parents && parentsPolicy !== 'none' ? (
        <List.Item
          testID="more-guardians"
          title={t('parents.my_guardians')}
          left={(p) => <List.Icon {...p} icon="account-child-outline" />}
          onPress={() => router.push('/my-guardians')}
        />
      ) : null}
      {active?.role === 'student' ? (
        <List.Item
          testID="more-mistakes"
          title={t('mistakes.title')}
          left={(p) => <List.Icon {...p} icon="notebook-edit-outline" />}
          onPress={() => router.push('/mistakes')}
        />
      ) : null}
      {active?.role === 'owner' || active?.role === 'front_desk' || active?.role === 'student' ? (
        <List.Item
          testID="more-certificates"
          title={active.role === 'student' ? t('certs.mine') : t('certs.title')}
          left={(p) => <List.Icon {...p} icon="certificate-outline" />}
          onPress={() => router.push('/certificates')}
        />
      ) : null}
      {active?.role === 'owner' || active?.role === 'front_desk' ? (
        <List.Item
          testID="more-data"
          title={t('data.title')}
          left={(p) => <List.Icon {...p} icon="database-sync-outline" />}
          onPress={() => router.push('/data')}
        />
      ) : null}
      {active?.role === 'owner' || active?.role === 'front_desk' ? (
        <List.Item
          testID="more-settings"
          title={t('settings.title')}
          left={(p) => <List.Icon {...p} icon="tune-variant" />}
          onPress={() => router.push('/settings')}
        />
      ) : null}
      {active?.role === 'owner' ? (
        <>
          <List.Item
            testID="more-staff"
            title={t('staff.title')}
            left={(p) => <List.Icon {...p} icon="account-tie-outline" />}
            onPress={() => router.push('/staff')}
          />
          {hasStats ? (
            <List.Item testID="more-stats" title={t('stats.title')} left={(p) => <List.Icon {...p} icon="chart-bar" />} onPress={() => router.push('/stats')} />
          ) : null}
          {hasPayroll ? (
            <List.Item
              testID="more-payroll"
              title={t('payroll.title')}
              left={(p) => <List.Icon {...p} icon="cash-multiple" />}
              onPress={() => router.push('/payroll')}
            />
          ) : null}
          <List.Item testID="more-plan" title={t('plan.title')} left={(p) => <List.Icon {...p} icon="tag-outline" />} onPress={() => router.push('/plan')} />
          <List.Item testID="more-audit" title={t('audit.title')} left={(p) => <List.Icon {...p} icon="history" />} onPress={() => router.push('/audit')} />
          <List.Item
            testID="more-restore"
            title={t('restore.title')}
            left={(p) => <List.Icon {...p} icon="delete-restore" />}
            onPress={() => router.push('/restore')}
          />
        </>
      ) : null}
      {active?.role === 'teacher' ? (
        <List.Item
          testID="more-payslips"
          title={t('payroll.mine')}
          left={(p) => <List.Icon {...p} icon="cash-multiple" />}
          onPress={() => router.push('/payslips')}
        />
      ) : null}
      <RoleSwitcher />
      <SectionTitle>{t('more.language')}</SectionTitle>
      <LanguagePicker persist />
      <Button testID="sign-out" mode="outlined" icon="logout" onPress={() => void signOut()} style={{ marginTop: 24 }}>
        {t('auth.sign_out')}
      </Button>
      <List.Item title={APP_NAME} description={`${t('more.version')} ${Constants.expoConfig?.version ?? ''}`} />
    </Screen>
  );
}
