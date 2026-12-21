import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useActive } from '@/auth/AuthProvider';
import { Screen } from '@/components/ui';
import { LazyIntakeBoard as IntakeBoard } from '@/features/intakes/LazyIntakeBoard';

export default function IntakesScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  return (
    <Screen testID="intakes-screen">
      <Stack.Screen options={{ headerShown: true, title: t('intake.title') }} />
      {centreId ? <IntakeBoard centreId={centreId} /> : null}
    </Screen>
  );
}
