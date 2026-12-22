import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native-paper';

import { getSessionRoster } from '@/api/teacher';
import { AsyncView, Screen } from '@/components/ui';
import { AttendanceWithDraft } from '@/features/classReps/AttendanceWithDraft';
import { formatDate, formatTime } from '@/lib/format';
import { useOfflineQueue } from '@/lib/offline';
import { useAsync } from '@/lib/useAsync';
import { levelLabel } from '@/lib/levels';

export default function AttendanceScreen() {
  const { t } = useTranslation();
  const offlineQueue = useOfflineQueue();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const state = useAsync(() => getSessionRoster(sessionId), [sessionId], !!sessionId);
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: t('attendance.title') }} />
      <AsyncView state={state}>
        {({ session, roster }) => (
          <>
            <Text variant="titleMedium">
              {levelLabel(t, session.class?.level)} · {session.class?.name} — {formatDate(session.date)} {formatTime(session.start_time)}-{formatTime(session.end_time)}
            </Text>
            <AttendanceWithDraft
              sessionId={session.id}
              roster={roster}
              onChanged={() => void state.reload()}
              onSave={(rows) => offlineQueue.runOrQueue('attendance', { sessionId: session.id, rows })}
            />
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
