import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { lookupPayoutName, type Operator, type PayoutRequest, type PayoutResult, payoutErrorKey, requestPayout } from '@/api/wallet';
import { formatXAF } from '@/lib/format';
import { ApiError } from '@/lib/functions';

/** Prefix of a Cameroonian number → operator (same plan as the backend). */
export function guessOperator(phone: string): Operator {
  const d = phone.replace(/\D/g, '').replace(/^00/, '').replace(/^237/, '');
  return /^(69|655|656|657|658|659|686|687|688|689|640)/.test(d) ? 'orange' : 'mtn';
}

export function isCmMobile(phone: string): boolean {
  const d = phone.replace(/\D/g, '').replace(/^00/, '').replace(/^237/, '');
  return /^6\d{8}$/.test(d);
}

/**
 * Two-step confirmation for money leaving the centre balance: number → name registered at the operator →
 * explicit confirm. Used for salaries and staff payments (withdrawals go to a registered payout number).
 * Mount it only while open: the number starts from defaultPhone on each opening.
 */
export function PayoutDialog({
  visible,
  centreId,
  title,
  amount,
  fee,
  defaultPhone,
  request,
  onDismiss,
  onDone,
}: {
  visible: boolean;
  centreId: string;
  title: string;
  amount: number;
  fee: number;
  defaultPhone?: string | null;
  request: Omit<PayoutRequest, 'phone' | 'operator' | 'recipient_name'>;
  onDismiss: () => void;
  onDone: (r: PayoutResult) => void;
}) {
  const { t } = useTranslation();
  const [phone, setPhone] = useState(defaultPhone ?? '');
  const [operator, setOperator] = useState<Operator>(guessOperator(defaultPhone ?? ''));
  const [name, setName] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const lookup = async () => {
    setError(null);
    if (!isCmMobile(phone)) {
      setError(t('wallet.errors.phone'));
      return;
    }
    setBusy(true);
    try {
      const r = await lookupPayoutName(centreId, phone, operator);
      setName(r.name);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await requestPayout(centreId, { ...request, phone, operator, recipient_name: name ?? undefined });
      onDone(r);
    } catch (e) {
      const msg = (e as Error).message;
      const key = payoutErrorKey(msg);
      setError(e instanceof ApiError && e.status === 402 ? t('wallet.refused', { reason: msg }) : key ? t(key) : msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={busy ? undefined : onDismiss} testID="payout-dialog">
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content style={{ gap: 8 }}>
          <Text variant="titleMedium" testID="payout-amount">
            {formatXAF(amount)}
            {fee > 0 ? ` + ${t('wallet.fee', { amount: formatXAF(fee) })}` : ''}
          </Text>
          <SegmentedButtons
            value={operator}
            onValueChange={(v) => {
              setOperator(v as Operator);
              setName(undefined);
            }}
            buttons={[
              { value: 'mtn', label: 'MTN MoMo', testID: 'payout-op-mtn' },
              { value: 'orange', label: 'Orange Money', testID: 'payout-op-orange' },
            ]}
          />
          <TextInput
            mode="outlined"
            dense
            label={t('wallet.phone')}
            keyboardType="phone-pad"
            placeholder="6XX XX XX XX"
            value={phone}
            onChangeText={(v) => {
              setPhone(v);
              setName(undefined);
              if (isCmMobile(v)) setOperator(guessOperator(v));
            }}
            testID="payout-phone"
          />
          {name !== undefined ? (
            <Text testID="payout-name" style={{ fontWeight: '600' }}>
              {name ? t('wallet.registered_name', { name }) : t('wallet.no_name')}
            </Text>
          ) : null}
          {name !== undefined ? <Text variant="bodySmall">{t('wallet.check_name')}</Text> : null}
          {error ? (
            <HelperText type="error" testID="payout-error">
              {error}
            </HelperText>
          ) : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} disabled={busy}>
            {t('common.cancel')}
          </Button>
          {name === undefined ? (
            <Button mode="contained" onPress={lookup} loading={busy} disabled={busy} testID="payout-check">
              {t('wallet.check')}
            </Button>
          ) : (
            <Button mode="contained" onPress={confirm} loading={busy} disabled={busy} testID="payout-confirm">
              {t('wallet.send', { amount: formatXAF(amount) })}
            </Button>
          )}
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
