import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from 'react-native-paper';

import { examModuleMax, getExamWithResults, saveExamResults } from '@/api/teacher';
import { AsyncView, Screen } from '@/components/ui';
import { ExamResultsEditor } from '@/features/teacher/ExamResultsEditor';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

export default function CentreExamScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => getExamWithResults(id), [id], !!id);
  return (
    <Screen testID="centre-exam">
      <Stack.Screen options={{ headerShown: true, title: t('exams.results') }} />
      <AsyncView state={state}>
        {({ exam, results, students }) => (
          <>
            <Card mode="outlined">
              <Card.Title title={exam.title ?? t(`exams.type.${exam.type}`)} subtitle={`${t(`exams.type.${exam.type}`)} · ${t(`exams.format.${exam.format ?? 'goethe'}`)} · ${exam.level_key ?? exam.level ?? ''} · ${exam.class?.name ?? ''} · ${formatDate(exam.date)}`} />
            </Card>
            <ExamResultsEditor
              students={students}
              maxPerModule={Number(exam.max_points_per_module)}
              moduleMax={examModuleMax(exam)}
              format={exam.format ?? 'goethe'}
              initial={Object.fromEntries(results.map((r) => [r.student_id, r]))}
              onSave={async (rows) => {
                await saveExamResults(exam.id, rows);
                await state.reload();
              }}
            />
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
