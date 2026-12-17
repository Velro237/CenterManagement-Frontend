import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { AdminHome } from '@/features/admin/AdminHome';

export default function PlatformExamsScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('platform.exam_sources') }} />
      <AdminHome />
    </>
  );
}
