import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { voidPayment } from '@/api/finance';
import { errorText } from '@/lib/errors';
import { formatXAF } from '@/lib/format';

/** Owner: cancel a payment that was entered by mistake. The amount is open again, the receipt is marked as cancelled. */
export function VoidPaymentButton({ payment, onVoided }: { payment: { id: string; amount: number; receipt_payment_id: string; receipt: { number: string } | null }; onVoided: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await voidPayment(payment.receipt_payment_id, reason.trim());
      setOpen(false);
      onVoided();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button compact icon="cash-remove" textColor="#C62828" onPress={() => setOpen(true)} testID={`payment-${payment.id}-void`}>
        {t('sfile.void.button')}
      </Button>
      <Portal>
        <Dialog visible={open} dismissable={!busy} onDismiss={() => setOpen(false)}>
          <Dialog.Title>{t('sfile.void.title', { amount: formatXAF(payment.amount) })}</Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            <Text>{t('sfile.void.hint', { number: payment.receipt?.number ?? '' })}</Text>
            <TextInput mode="outlined" label={t('sfile.void.reason')} value={reason} onChangeText={setReason} maxLength={200} testID="void-reason" />
            {error ? (
              <HelperText type="error" testID="void-error">
                {error}
              </HelperText>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={busy} onPress={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button textColor="#C62828" loading={busy} disabled={busy || reason.trim().length < 3} onPress={() => void confirm()} testID="void-confirm">
              {t('sfile.void.button')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
