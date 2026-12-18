import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { HelperText, Text } from 'react-native-paper';

import { repRoster, submitAttendanceDraft } from '@/api/classReps';
import { AsyncView, Screen } from '@/components/ui';
import { AttendanceSheet } from '@/features/teacher/AttendanceSheet';
import { formatDate, formatTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Class representative: names only, one tap per student, "send to teacher". Nothing counts until the teacher confirms. */
export default function RepAttendanceScreen() {
  const { t } = useTranslation();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const state = useAsync(() => repRoster(sessionId), [sessionId], !!sessionId);
  return (
    <Screen testID="rep-screen">
      <Stack.Screen options={{ headerShown: true, title: t('reps.title') }} />
      <AsyncView state={state}>
        {(d) => (
          <>
            <Text variant="titleMedium">
              {d.session.class_name} — {formatDate(d.session.date)} {formatTime(d.session.start_time)}-{formatTime(d.session.end_time)}
            </Text>
            {d.confirmed ? (
              <HelperText type="info" testID="rep-confirmed">{t('reps.state.confirmed')}</HelperText>
            ) : (
              <>
                <HelperText type="info">{t('reps.send_hint')}</HelperText>
                <AttendanceSheet
                  key={d.session.id}
                  roster={d.students.map((s) => ({ ...s, note: null }))}
                  saveLabel={t('reps.send')}
                  savedLabel={(n) => t('reps.sent', { count: n })}
                  onSave={async (rows) => {
                    await submitAttendanceDraft(d.session.id, rows);
                  }}
                />
              </>
            )}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
