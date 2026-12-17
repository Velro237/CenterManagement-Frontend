import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { LevelPass } from '@/features/student/LevelPass';

export default function LevelPassScreen() {
  const { t } = useTranslation();
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('pass.screen_title') }} />
      <LevelPass levelId={levelId} />
    </>
  );
}
