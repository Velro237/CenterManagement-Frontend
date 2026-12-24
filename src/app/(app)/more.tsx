import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, List, Text } from 'react-native-paper';

import { useAuth, useFeature, useModule, useSetting } from '@/auth/AuthProvider';
import { Hero, IconBadge, ListCard, Screen, SectionTitle } from '@/components/ui';
import { APP_NAME } from '@/config';
import { LanguagePicker } from '@/features/common/LanguagePicker';
import { RoleSwitcher } from '@/features/common/RoleSwitcher';

/** One menu row: coloured icon, title, chevron. */
function MenuItem({ title, icon, onPress, testID }: { title?: string | null; icon: string; onPress?: () => void; testID?: string }) {
  return (
    <List.Item
      testID={testID}
      title={title}
      titleStyle={styles.itemTitle}
      onPress={onPress}
      style={styles.item}
      left={() => <IconBadge icon={icon} index={iconIndex(icon)} size={18} />}
      right={(p) => (onPress ? <List.Icon {...p} icon="chevron-right" /> : null)}
    />
  );
}

/** Stable colour per icon so the same entry keeps its colour across roles. */
function iconIndex(icon: string) {
  let h = 0;
  for (let i = 0; i < icon.length; i++) h = (h * 31 + icon.charCodeAt(i)) >>> 0;
  return h;
}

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
  return (
    <Screen testID="more-screen">
      <Hero
        title={profile?.full_name ?? ''}
        subtitle={[profile?.phone, profile?.email].filter(Boolean).join(' · ')}
        name={profile?.full_name}
      >
        <View style={styles.roleChip}>
          <Text style={styles.roleLabel}>{t('more.current_role')}</Text>
          <Text style={styles.roleText} numberOfLines={1}>
            {`${active ? t(`roles.${active.role}`) : ''}${active?.centre_name ? ` · ${active.centre_name}` : ''}`}
          </Text>
        </View>
      </Hero>
      <ListCard>
        <MenuItem testID="more-profile" title={t('profile.title')} icon="account-circle-outline" onPress={() => router.push('/profile')} />
      </ListCard>
      <ListCard title={t('ui.group_messages')}>
      <MenuItem
        testID="more-notifications"
        title={t('notif.title')}
        icon="bell-outline"
        onPress={() => router.push('/notifications')}
      />
      <MenuItem
        testID="more-notify-settings"
        title={t('notify.settings_title')}
        icon="bell-cog-outline"
        onPress={() => router.push('/notification-settings')}
      />
      {active?.role === 'owner' || active?.role === 'front_desk' ? (
        <>
          <MenuItem
            testID="more-notify-log"
            title={t('notify.log_title')}
            icon="send-check-outline"
            onPress={() => router.push('/notification-log')}
          />
          <MenuItem
            testID="more-notify-templates"
            title={t('notify.templates_title')}
            icon="text-box-edit-outline"
            onPress={() => router.push('/notification-templates')}
          />
        </>
      ) : null}
      </ListCard>
      <ListCard title={t('ui.group_teaching')}>
      {active?.role === 'owner' || active?.role === 'teacher' ? (
        <MenuItem
          testID="more-content"
          title={t('content.title_centre')}
          icon="bookshelf"
          onPress={() => router.push('/content')}
        />
      ) : null}
      {casesOn && (active?.role === 'owner' || active?.role === 'front_desk') ? (
        <MenuItem
          testID="more-cases"
          title={t('cases.title')}
          icon="briefcase-outline"
          onPress={() => router.push('/cases')}
        />
      ) : null}
      {textbooksOn && active && ['owner', 'front_desk', 'teacher'].includes(active.role) ? (
        <MenuItem
          testID="more-textbooks"
          title={t('textbooks.title')}
          icon="book-open-variant"
          onPress={() => router.push('/textbooks')}
        />
      ) : null}
      {active && ['owner', 'front_desk', 'teacher', 'tutor'].includes(active.role) ? (
        <MenuItem
          testID="more-timetable"
          title={t('sched.timetable')}
          icon="calendar-week"
          onPress={() => router.push('/timetable')}
        />
      ) : null}
      {active?.role === 'owner' || active?.role === 'front_desk' ? (
        <MenuItem testID="more-rooms" title={t('sched.rooms_title')} icon="door" onPress={() => router.push('/rooms')} />
      ) : null}
      {active?.role === 'owner' ? (
        <MenuItem testID="more-pass-rule" title={t('scale.menu')} icon="check-decagram-outline" onPress={() => router.push('/pass-rule')} />
      ) : null}
      {active?.role === 'owner' && assessOn ? (
        <MenuItem
          testID="more-assessment-plan"
          title={t('assess.plan_title')}
          icon="clipboard-list-outline"
          onPress={() => router.push('/assessment-plan')}
        />
      ) : null}
      {(active?.role === 'owner' || active?.role === 'front_desk') && (parents || absenceThreshold != null) ? (
        <MenuItem
          testID="more-desk-tasks"
          title={t('desk.title')}
          icon="clipboard-account-outline"
          onPress={() => router.push('/desk-tasks')}
        />
      ) : null}
      {active?.role === 'student' && !active.is_platform && parents && parentsPolicy !== 'none' ? (
        <MenuItem
          testID="more-guardians"
          title={t('parents.my_guardians')}
          icon="account-child-outline"
          onPress={() => router.push('/my-guardians')}
        />
      ) : null}
      {active?.role === 'student' && active.is_platform ? (
        <MenuItem testID="more-learner-profile" title={t('solo.my_profile')} icon="account-school-outline" onPress={() => router.push('/onboarding')} />
      ) : null}
      {active?.role === 'student' && !active.is_platform ? (
        <MenuItem testID="more-documents" title={t('students.my_documents')} icon="file-document-multiple-outline" onPress={() => router.push('/my-documents')} />
      ) : null}
      {active?.role === 'student' ? (
        <MenuItem
          testID="more-mistakes"
          title={t('mistakes.title')}
          icon="notebook-edit-outline"
          onPress={() => router.push('/mistakes')}
        />
      ) : null}
      {active?.role === 'owner' || active?.role === 'front_desk' || (active?.role === 'student' && !active.is_platform) ? (
        <MenuItem
          testID="more-certificates"
          title={active.role === 'student' ? t('certs.mine') : t('certs.title')}
          icon="certificate-outline"
          onPress={() => router.push('/certificates')}
        />
      ) : null}
      </ListCard>
      <ListCard title={t('ui.group_admin')}>
      {active && ['owner', 'front_desk', 'director_viewer'].includes(active.role) ? (
        <MenuItem testID="more-centre-profile" title={t('ui.centre_profile')} icon="domain" onPress={() => router.push('/centre-profile')} />
      ) : null}
      {active?.role === 'owner' || active?.role === 'front_desk' ? (
        <MenuItem
          testID="more-data"
          title={t('data.title')}
          icon="database-sync-outline"
          onPress={() => router.push('/data')}
        />
      ) : null}
      {active?.role === 'owner' || active?.role === 'front_desk' ? (
        <MenuItem
          testID="more-settings"
          title={t('settings.title')}
          icon="tune-variant"
          onPress={() => router.push('/settings')}
        />
      ) : null}
      {active?.role === 'owner' ? (
        <>
          <MenuItem
            testID="more-staff"
            title={t('staff.title')}
            icon="account-tie-outline"
            onPress={() => router.push('/staff')}
          />
          {hasStats ? (
            <MenuItem testID="more-stats" title={t('stats.title')} icon="chart-bar" onPress={() => router.push('/stats')} />
          ) : null}
          {hasPayroll ? (
            <MenuItem
              testID="more-payroll"
              title={t('payroll.title')}
              icon="cash-multiple"
              onPress={() => router.push('/payroll')}
            />
          ) : null}
          <MenuItem testID="more-wallet" title={t('wallet.title')} icon="wallet-outline" onPress={() => router.push('/wallet')} />
          <MenuItem testID="more-plan" title={t('plan.title')} icon="tag-outline" onPress={() => router.push('/plan')} />
          <MenuItem testID="more-audit" title={t('audit.title')} icon="history" onPress={() => router.push('/audit')} />
          <MenuItem
            testID="more-restore"
            title={t('restore.title')}
            icon="delete-restore"
            onPress={() => router.push('/restore')}
          />
        </>
      ) : null}
      {active?.role === 'teacher' ? (
        <MenuItem
          testID="more-payslips"
          title={t('payroll.mine')}
          icon="cash-multiple"
          onPress={() => router.push('/payslips')}
        />
      ) : null}
      {active && ['owner', 'front_desk', 'teacher', 'tutor', 'director_viewer'].includes(active.role) ? (
        <MenuItem testID="more-support" title={t('support.contact')} icon="lifebuoy" onPress={() => router.push('/support')} />
      ) : null}
      </ListCard>
      <RoleSwitcher />
      <SectionTitle>{t('more.language')}</SectionTitle>
      <LanguagePicker persist />
      <Button testID="sign-out" mode="outlined" icon="logout" onPress={() => void signOut()} style={{ marginTop: 24 }}>
        {t('auth.sign_out')}
      </Button>
      <Text variant="bodySmall" style={styles.version}>{`${APP_NAME} · ${t('more.version')} ${Constants.expoConfig?.version ?? ''}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { paddingLeft: 12, paddingVertical: 6 },
  itemTitle: { fontWeight: '500' },
  roleChip: { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, alignSelf: 'flex-start', maxWidth: '100%' },
  roleLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6 },
  roleText: { color: '#FFFFFF', fontWeight: '600' },
  version: { textAlign: 'center', color: '#64748B', marginTop: 8 },
});
