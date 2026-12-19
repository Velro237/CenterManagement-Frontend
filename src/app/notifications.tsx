import { router, Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, List } from 'react-native-paper';

import { listNotifications, markNotificationsRead } from '@/api/exams';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { notificationTarget, notificationText } from '@/features/common/notificationText';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

const ICONS: Record<string, string> = {
  exam_registration_open: 'calendar-check',
  exam_registration_closing: 'calendar-alert',
  exam_soon: 'flag-checkered',
  certificate_expiring: 'certificate-outline',
  app_pass_activated: 'lock-open-variant',
  submission_graded: 'clipboard-check',
  exam_fetch_failed: 'cloud-alert',
  exam_changes_pending: 'cloud-sync',
  platform_message: 'bullhorn-outline',
  centre_created: 'domain-plus',
  centre_suspended: 'lock-outline',
  centre_active: 'lock-open-variant-outline',
  staff_invited: 'account-plus-outline',
  parent_invited: 'account-child-outline',
  guardian_consent_request: 'account-question-outline',
  absence_alert: 'calendar-alert',
  absence_alert_staff: 'calendar-alert',
  meeting_requested: 'account-voice',
  meeting_answered: 'calendar-check-outline',
  attendance_draft: 'clipboard-check-outline',
  assessment_at_risk: 'alert-outline',
  assessment_at_risk_staff: 'alert-outline',
  assessment_result: 'school-outline',
  promotion_pending: 'account-arrow-up-outline',
  promotion_confirmed: 'account-arrow-up',
  retake_scheduled: 'restore',
  reports_to_sign: 'draw-pen',
  report_available: 'file-document-outline',
  assignment_new: 'clipboard-plus-outline',
  assignment_due_changed: 'calendar-edit',
  assignment_due_soon: 'clock-alert-outline',
  payment_due_soon: 'cash-clock',
  payment_due_today: 'cash-clock',
  payment_overdue: 'cash-remove',
  payment_blocked: 'lock-outline',
  receipt_issued: 'receipt',
  class_message: 'message-text-outline',
  daily_summary: 'monitor-dashboard',
  case_opened: 'folder-plus-outline',
  student_transferred: 'swap-horizontal',
  case_stage: 'swap-horizontal',
  case_appointment: 'calendar-clock',
  case_document_rejected: 'file-alert-outline',
  pass_allocated: 'ticket-confirmation-outline',
  teacher_absent: 'account-clock-outline',
  substitute_assigned: 'account-switch',
  reports_to_comment: 'file-document-edit-outline',
};

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { profileId } = useActive();
  const state = useAsync(() => listNotifications(profileId!), [profileId], !!profileId);
  const unread = (state.data ?? []).filter((n) => !n.read_at).map((n) => n.id);
  return (
    <Screen testID="notifications-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('notif.title') }} />
      <Button icon="bell-cog-outline" testID="notif-settings" style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/notification-settings')}>
        {t('notify.settings_title')}
      </Button>
      {unread.length ? (
        <Button
          icon="check-all"
          onPress={async () => {
            await markNotificationsRead(unread);
            await state.reload();
          }}
          testID="notif-read-all"
          style={{ alignSelf: 'flex-start' }}
        >
          {t('notif.read_all')}
        </Button>
      ) : null}
      <AsyncView state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon="bell-outline" title={t('notif.none')} />
          ) : (
            <>
              {rows.map((n) => (
                <List.Item
                  key={n.id}
                  testID={`notif-${n.type}`}
                  title={notificationText(t, n.type, n.payload)}
                  titleNumberOfLines={3}
                  titleStyle={n.read_at ? undefined : { fontWeight: '700' }}
                  description={formatDate(n.created_at)}
                  left={(p) => <List.Icon {...p} icon={ICONS[n.type] ?? 'bell'} />}
                  onPress={async () => {
                    if (!n.read_at) {
                      await markNotificationsRead([n.id]);
                      await state.reload();
                    }
                    const target = notificationTarget(n.type, n.centre_id ?? null, n.payload ?? {});
                    if (target) router.push(target as never);
                  }}
                />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
