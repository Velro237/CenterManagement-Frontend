import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { validatePayment } from '@/api/finance';
import type { PaymentMethod } from '@/api/types';
import { formatXAF } from '@/lib/format';
import { errorText } from '@/lib/errors';

export interface PaymentFormValues {
  amount: number;
  method: PaymentMethod;
  reference: string;
  note: string;
}

export function PaymentForm({ balance, onSubmit }: { balance: number; onSubmit: (v: PaymentFormValues) => Promise<void> }) {
  const { t } = useTranslation();
  const [amount, setAmount] = useState(String(balance));
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const n = Number(amount);
  const errorKey = amount === '' ? null : validatePayment(n, balance, method, reference);

  const submitting = useRef(false);
  const submit = async () => {
    if (submitting.current || errorKey || !amount) return;
    submitting.current = true;
    setBusy(true);
    setServerError(null);
    try {
      await onSubmit({ amount: n, method, reference, note });
    } catch (e) {
      setServerError(errorText(t, e));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 12 }} testID="payment-form">
      <Text variant="titleMedium" testID="payment-remaining">
        {t('payment.remaining')} : {formatXAF(balance)}
      </Text>
      <TextInput
        testID="payment-amount"
        mode="outlined"
        label={t('payment.amount')}
        keyboardType="number-pad"
        value={amount}
        onChangeText={(v) => setAmount(v.replace(/\D/g, ''))}
        right={<TextInput.Affix text="FCFA" />}
        error={!!errorKey && errorKey !== 'payment.errors.reference_required'}
      />
      <Button compact mode="text" onPress={() => setAmount(String(balance))}>
        {t('payment.pay_full')}
      </Button>
      <Text variant="labelLarge">{t('payment.method')}</Text>
      <SegmentedButtons
        value={method}
        onValueChange={(v) => setMethod(v as PaymentMethod)}
        buttons={[
          { value: 'cash', label: t('payment.method_cash'), icon: 'cash', testID: 'method-cash' },
          { value: 'momo', label: t('payment.method_momo'), testID: 'method-momo' },
          { value: 'orange', label: t('payment.method_orange'), testID: 'method-orange' },
        ]}
      />
      {method !== 'cash' ? (
        <TextInput testID="payment-reference" mode="outlined" label={`${t('payment.reference')} *`} value={reference} onChangeText={setReference} autoCapitalize="characters" />
      ) : null}
      <TextInput mode="outlined" label={t('payment.note')} value={note} onChangeText={setNote} />
      {errorKey ? (
        <HelperText type="error" testID="payment-error">
          {t(errorKey)}
        </HelperText>
      ) : null}
      {serverError ? <HelperText type="error">{serverError}</HelperText> : null}
      <Button testID="payment-submit" mode="contained" icon="cash-check" onPress={() => void submit()} loading={busy} disabled={busy || !!errorKey || amount === ''}>
        {t('payment.record')} {amount ? formatXAF(n) : ''}
      </Button>
    </View>
  );
}
