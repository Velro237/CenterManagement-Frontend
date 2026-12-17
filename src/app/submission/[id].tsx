import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Text } from 'react-native-paper';

import { signedUrl } from '@/api/finance';
import { getSubmission, gradeSubmission } from '@/api/teacher';
import { AsyncView, Row, Screen, SectionTitle } from '@/components/ui';
import { AiFeedbackCard, GradingPanel } from '@/features/teacher/GradingPanel';
import { formatDate } from '@/lib/format';
import { openUrl } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';

export default function SubmissionScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => getSubmission(id), [id], !!id);
  return (
    <Screen testID="submission-detail">
      <Stack.Screen options={{ headerShown: true, title: t('grading.title') }} />
      <AsyncView state={state}>
        {(s) => (
          <>
            <Card mode="outlined">
              <Card.Title title={s.student?.full_name ?? ''} subtitle={`${s.assignment?.title ?? ''} · ${formatDate(s.submitted_at)} · ${t(`grading.status.${s.status}`)}`} />
              {s.assignment?.instructions ? (
                <Card.Content>
                  <Text variant="bodySmall">{s.assignment.instructions}</Text>
                </Card.Content>
              ) : null}
            </Card>
            <SectionTitle>{t('grading.student_work')}</SectionTitle>
            {s.text ? (
              <Card mode="contained">
                <Card.Content>
                  <Text testID="submission-text">{s.text}</Text>
                </Card.Content>
              </Card>
            ) : null}
            <Row>
              {s.files.map((_, i) => (
                <Button key={i} icon="image" mode="outlined" onPress={async () => openUrl(await signedUrl('submission_file', s.id, i))}>
                  {t('grading.attachments')} {i + 1}
                </Button>
              ))}
              {s.audio_path ? (
                <Button icon="play" mode="outlined" onPress={async () => openUrl(await signedUrl('submission_audio', s.id))}>
                  {t('grading.listen')}
                </Button>
              ) : null}
            </Row>
            {s.ai_feedback ? <AiFeedbackCard feedback={s.ai_feedback} score={s.ai_score} max={s.assignment?.max_score ?? 20} /> : null}
            <GradingPanel
              maxScore={s.assignment?.max_score ?? 20}
              aiScore={s.ai_score}
              initialScore={s.teacher_score}
              initialFeedback={s.teacher_feedback}
              onSave={async (score, feedback) => {
                await gradeSubmission(s.id, score, feedback);
              }}
            />
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
