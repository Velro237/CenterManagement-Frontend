import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native-paper';

import { getReviewQueue } from '@/api/practice';
import { AsyncView, Screen } from '@/components/ui';
import { ReviewSession } from '@/features/practice/ReviewSession';
import { useAsync } from '@/lib/useAsync';

export default function ReviewScreen() {
  const { t } = useTranslation();
  const q = useAsync(() => getReviewQueue(20), []);
  return (
    <Screen testID="review-screen">
      <Stack.Screen options={{ headerShown: true, title: t('review.title') }} />
      <Text variant="bodySmall">{t('review.hint')}</Text>
      <AsyncView state={q}>{(d) => <ReviewSession items={d.items} />}</AsyncView>
    </Screen>
  );
}
