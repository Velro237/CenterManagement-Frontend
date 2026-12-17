import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native-paper';

import { verifyCertificate } from '@/api/certificates';
import { AsyncView, Screen } from '@/components/ui';
import { APP_NAME } from '@/config';
import { VerifyView } from '@/features/certificates/VerifyView';
import { useAsync } from '@/lib/useAsync';

/** Public page (no login): target of the QR code printed on every certificate. */
export default function VerifyCertificate() {
  const { t } = useTranslation();
  const { token } = useLocalSearchParams<{ token: string }>();
  const v = useAsync(() => verifyCertificate(token), [token], !!token);
  return (
    <Screen testID="verify-screen">
      <Text variant="titleMedium">{t('verify.title', { app: APP_NAME })}</Text>
      <AsyncView state={v}>{(r) => <VerifyView v={r} />}</AsyncView>
    </Screen>
  );
}
