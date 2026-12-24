import { router, Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { LimitNotice } from '@/features/common/LimitNotice';
import { EmptyState, Loading, Screen } from '@/components/ui';
import ClassForm from '@/features/classes/ClassForm';
import { useRightStatus } from '@/features/staff/useRights';

export default function NewClassScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ intake?: string; level?: string; start?: string; time?: string; end?: string; room?: string; teacher?: string }>();
  const allowed = useRightStatus('classes');
  const intake = params.intake === '1';
  if (allowed === null) return <Loading />;
  if (!allowed) {
    return (
      <Screen testID="class-new-denied">
        <Stack.Screen options={{ headerShown: true, title: t('classes.new') }} />
        <EmptyState icon="lock-outline" title={t('errors.right_missing')} />
      </Screen>
    );
  }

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
