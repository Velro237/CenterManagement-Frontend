import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';
import { Screen } from '@/components/ui';

export default function HomeTab() {
  const { t } = useTranslation();
  const { profile, active } = useAuth();
  return (
    <Screen testID="home-screen">
      <Text variant="headlineSmall">{profile?.full_name}</Text>
      <Text testID="home-role">
        {active ? t(`roles.${active.role}`) : ''}
        {active?.centre_name ? ` · ${active.centre_name}` : ''}
      </Text>
    </Screen>
  );
}
