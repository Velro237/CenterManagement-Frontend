import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Text } from 'react-native-paper';

import { generateReceipt, getFee, recordPayment, type RecordPaymentResult } from '@/api/finance';
import { AsyncView, Screen } from '@/components/ui';
import { PaymentForm } from '@/features/finance/PaymentForm';
import { formatDate, formatXAF } from '@/lib/format';
import { openUrl } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';

export default function NewPaymentScreen() {
  const { t } = useTranslation();
  const { feeId } = useLocalSearchParams<{ feeId: string }>();
  const fee = useAsync(() => getFee(feeId), [feeId], !!feeId);
  const [result, setResult] = useState<(RecordPaymentResult & { amount: number }) | null>(null);
  const [opening, setOpening] = useState(false);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: t('payment.title') }} />
      <AsyncView state={fee}>
        {(f) => (
          <>
            <Card mode="outlined">
              <Card.Title title={f.student?.full_name ?? ''} subtitle={`${f.label ?? t(`fee.${f.type}`)} · ${formatXAF(f.amount)} · ${t('students.due')} ${formatDate(f.due_date)}`} />
            </Card>
            {result ? (
              <Card mode="contained" testID="payment-success">
                <Card.Title title={t('payment.success')} subtitle={`${t('payment.receipt')} ${result.receipt_number}`} left={() => <Text style={{ fontSize: 28 }}>✅</Text>} />
                <Card.Content>
                  <Text>
                    {formatXAF(result.amount)} · {t('payment.balance_after')} : {formatXAF(result.balance_after)}
                  </Text>
                </Card.Content>
                <Card.Actions>
                  <Button
                    testID="payment-receipt"
                    icon="file-pdf-box"
                    loading={opening}
                    onPress={async () => {
                      setOpening(true);
                      try {
                        const r = await generateReceipt(result.payment_id);
                        await openUrl(r.url);
                      } finally {
                        setOpening(false);
                      }
                    }}
                  >
                    {t('payment.receipt_pdf')}
                  </Button>
                  <Button onPress={() => router.back()}>{t('common.close')}</Button>
                </Card.Actions>
              </Card>
            ) : (
              <PaymentForm
                balance={f.balance}
                onSubmit={async (v) => {
                  const r = await recordPayment(f.fee_id, v.amount, v.method, v.reference, v.note);
                  setResult({ ...r, amount: v.amount });
                }}
              />
            )}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
