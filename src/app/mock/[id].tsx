import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { getItem } from '@/api/learning';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { MockExam } from '@/features/practice/MockExam';
import { useAsync } from '@/lib/useAsync';

export default function MockExamScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { centreId } = useActive();
  const item = useAsync(() => getItem(id), [id], !!id);
  return (
    <Screen testID="mock-screen">
      <Stack.Screen options={{ headerShown: true, title: item.data?.title ?? t('mock.title') }} />
      <AsyncView state={item}>{(x) => (!x ? <EmptyState icon="lock" title={t('learn.locked')} hint={t('learn.locked_hint')} /> : <MockExam item={x} centreId={centreId} />)}</AsyncView>
    </Screen>
  );
}
