import { router, Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { LimitNotice } from '@/features/common/LimitNotice';
import { Screen } from '@/components/ui';
import ClassForm from '@/features/classes/ClassForm';

export default function NewClassScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ intake?: string; level?: string; start?: string; time?: string; end?: string; room?: string; teacher?: string }>();
  const intake = params.intake === '1';

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: intake ? t('intake.plan_title') : t('classes.new') }} />
      <LimitNotice limits={['max_classes']} />
      <ClassForm intake={intake} initialLevel={params.level} initialStart={params.start} initialTime={params.time} initialEndTime={params.end} initialRoom={params.room} initialTeacher={params.teacher} onSaved={(id) => {
        if (intake && router.canGoBack()) router.back();
        else if (intake) router.replace('/intakes');
        else router.replace({ pathname: '/class/[id]', params: { id } });
      }} />
    </Screen>
  );
}
