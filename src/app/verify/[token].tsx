import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native-paper';

import { isReceiptToken, verifyCertificate, verifyReceipt } from '@/api/certificates';
import { AsyncView, Screen } from '@/components/ui';
import { APP_NAME } from '@/config';
import { ReceiptVerifyView, VerifyView } from '@/features/certificates/VerifyView';
import { useAsync } from '@/lib/useAsync';

/** Public page (no login): target of the QR code printed on every certificate and receipt. */
export default function VerifyCertificate() {
  const { t } = useTranslation();
  const { token } = useLocalSearchParams<{ token: string }>();
  const receipt = isReceiptToken(token ?? '');
  const v = useAsync(
    async () => (receipt ? { receipt: await verifyReceipt(token) } : { certificate: await verifyCertificate(token) }),
    [token],
    !!token,
  );
  return (
    <Screen testID="verify-screen">
      <Text variant="titleMedium">{t(receipt ? 'verify.receipt.title' : 'verify.title', { app: APP_NAME })}</Text>
      <AsyncView state={v}>{(r) => (r.receipt ? <ReceiptVerifyView v={r.receipt} /> : <VerifyView v={r.certificate!} />)}</AsyncView>
    </Screen>
  );
}
