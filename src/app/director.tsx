import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { DirectorDashboard } from '@/features/director/DirectorDashboard';

export default function DirectorScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('director.title') }} />
      <DirectorDashboard />
    </>
  );
}
