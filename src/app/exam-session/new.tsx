import { router, Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { upsertExamSession } from '@/api/exams';
import { Screen } from '@/components/ui';
import { ExamSessionForm } from '@/features/admin/ExamSessionForm';

export default function NewExamSessionScreen() {
  const { t } = useTranslation();
  return (
    <Screen testID="exam-session-new">
      <Stack.Screen options={{ headerShown: true, title: t('admin.manual_entry') }} />
      <ExamSessionForm
        onSubmit={async (p) => {
          await upsertExamSession(p);
          if (router.canGoBack()) router.back();
          else router.replace('/admin');
        }}
      />
    </Screen>
  );
}
