import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { saveAttendance } from '@/api/teacher';
import { practiceSheet, savePracticeNote } from '@/api/tutors';
import { AsyncView, Screen, SectionTitle } from '@/components/ui';
import { AttendanceWithDraft } from '@/features/classReps/AttendanceWithDraft';
import { PracticeBriefCard } from '@/features/tutors/PracticeBriefCard';
import { formatDate, formatTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Practice session: brief, own attendance, short note. */
export default function PracticeScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => practiceSheet(id), [id], !!id);
  const [note, setNote] = useState<string | null>(null);
  const [noteSaved, setNoteSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Screen testID="practice-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('tutor.practice') }} />
      <AsyncView state={state}>
        {(d) => (
          <>
            <Text variant="titleMedium">
              {d.session.class_name} — {formatDate(d.session.date)} {formatTime(d.session.start_time)}–{formatTime(d.session.end_time)}
            </Text>
            <PracticeBriefCard brief={d.brief} />
            <SectionTitle>{t('attendance.title')}</SectionTitle>
            <AttendanceWithDraft
              sessionId={d.session.id}
              onChanged={() => void state.reload()}
              roster={d.students.map((s) => ({ ...s, note: null }))}
              onSave={async (rows) => {
                await saveAttendance(d.session.id, rows);
              }}
            />
            <SectionTitle>{t('tutor.note')}</SectionTitle>
            <TextInput
              testID="practice-note"
              mode="outlined"
              multiline
              maxLength={500}
              value={note ?? d.session.note ?? ''}
              onChangeText={(v) => {
                setNote(v);
                setNoteSaved(false);
              }}
            />
            <Button
              testID="practice-note-save"
              style={{ alignSelf: 'flex-start' }}
              onPress={async () => {
                setError(null);
                try {
                  await savePracticeNote(d.session.id, note ?? d.session.note ?? '');
                  setNoteSaved(true);
                } catch (e) {
                  setError(errorText(t, e));
                }
              }}
            >
              {t('common.save')}
            </Button>
            {noteSaved ? <HelperText type="info" testID="practice-note-saved">{t('common.saved')}</HelperText> : null}
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
