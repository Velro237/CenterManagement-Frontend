import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Text } from 'react-native-paper';

import { Screen } from '@/components/ui';

export default function VerifyCertificate() {
  const { token } = useLocalSearchParams<{ token: string }>();
  return (
    <Screen>
      <Text testID="verify-token">{token}</Text>
    </Screen>
  );
}
