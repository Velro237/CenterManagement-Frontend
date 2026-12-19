import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { getItem } from '@/api/learning';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Screen } from '@/components/ui';
import { MockExam } from '@/features/practice/MockExam';
import { useAsync } from '@/lib/useAsync';
import { LockedNotice } from '@/features/student/LockedNotice';

export default function MockExamScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { centreId } = useActive();
  const item = useAsync(() => getItem(id), [id], !!id);
  return (
    <Screen testID="mock-screen">
      <Stack.Screen options={{ headerShown: true, title: item.data?.title ?? t('mock.title') }} />
      <AsyncView state={item}>{(x) => (!x ? <LockedNotice /> : <MockExam item={x} centreId={centreId} />)}</AsyncView>
    </Screen>
  );
}
