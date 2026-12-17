import { router, Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, List } from 'react-native-paper';

import { listNotifications, markNotificationsRead } from '@/api/exams';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { notificationText } from '@/features/common/notificationText';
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
  assignment_new: 'clipboard-plus-outline',
  assignment_due_changed: 'calendar-edit',
  assignment_due_soon: 'clock-alert-outline',
};

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { profileId } = useActive();
  const state = useAsync(() => listNotifications(profileId!), [profileId], !!profileId);
  const unread = (state.data ?? []).filter((n) => !n.read_at).map((n) => n.id);
  return (
    <Screen testID="notifications-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('notif.title') }} />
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
                    if (typeof n.payload?.assignment_id === 'string') router.push(`/assignment/${n.payload.assignment_id}`);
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
