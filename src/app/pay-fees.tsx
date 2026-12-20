import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Button, Card, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { type FeeCheckoutStatus, getOnlinePaymentInfo, startFeeCheckout, waitForFeeCheckout } from '@/api/wallet';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Screen } from '@/components/ui';
import { guessOperator, isCmMobile } from '@/features/wallet/PayoutDialog';
import { formatXAF } from '@/lib/format';
import { openPaymentPage } from '@/lib/paymentPage';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

type Phase = 'form' | 'waiting' | 'done';

/** Student or guardian pays (part of) the open fees by Orange Money or MTN MoMo. */
export default function PayFeesScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ studentId?: string; centreId?: string; name?: string }>();
  const { centreId: activeCentre, profileId } = useActive();
  const centreId = params.centreId ?? activeCentre;
  const studentId = params.studentId ?? profileId;
  const info = useAsync(() => getOnlinePaymentInfo(studentId!, centreId!), [studentId, centreId], !!studentId && !!centreId);
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState<'momo' | 'orange'>('momo');
  const [phase, setPhase] = useState<Phase>('form');
  const [hint, setHint] = useState<string | null>(null);
  const [result, setResult] = useState<FeeCheckoutStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <Screen testID="pay-fees-screen">
      <Stack.Screen options={{ headerShown: true, title: params.name ? `${t('payfees.title')} · ${params.name}` : t('payfees.title') }} />
      <AsyncView state={info}>
        {(d) => {
          if (!d.enabled) return <Text testID="pay-fees-off">{t('payfees.off')}</Text>;
          if (d.balance <= 0 && phase === 'form') return <Text testID="pay-fees-nothing">{t('payfees.nothing')}</Text>;
          const n = Number(amount || d.balance);
          const pay = async () => {
            setError(null);
            const ph = phone || d.phone || '';
            if (!isCmMobile(ph)) return setError(t('wallet.errors.phone'));
            if (!Number.isInteger(n) || n < 100 || n > d.balance) return setError(t('payfees.amount_invalid', { max: formatXAF(d.balance) }));
            setPhase('waiting');
            try {
              const s = await startFeeCheckout({ studentId: studentId!, centreId: centreId!, amount: n, phone: ph, method });
              setHint(s.instructions ?? null);
              await openPaymentPage(s.redirect_url);
              const r = await waitForFeeCheckout(s.checkout_id);
              setResult(r);
              setPhase('done');
            } catch (e) {
              setError(errorText(t, e));
              setPhase('form');
            }
          };
          return (
            <>
              <Card mode="outlined">
                <Card.Title title={t('payfees.open', { amount: formatXAF(d.balance) })} subtitle={t('payfees.subtitle')} />
              </Card>
              {phase === 'form' ? (
                <>
                  <SegmentedButtons
                    value={method}
                    onValueChange={(v) => setMethod(v as 'momo' | 'orange')}
                    buttons={[
                      { value: 'momo', label: 'MTN MoMo', icon: 'cellphone', testID: 'pay-fees-mtn' },
                      { value: 'orange', label: 'Orange Money', icon: 'cellphone', testID: 'pay-fees-orange' },
                    ]}
                  />
                  <TextInput
                    mode="outlined"
                    label={t('wallet.phone')}
                    keyboardType="phone-pad"
                    placeholder={d.phone ?? '6XX XX XX XX'}
                    value={phone}
                    onChangeText={(v) => {
                      setPhone(v);
                      if (isCmMobile(v)) setMethod(guessOperator(v) === 'orange' ? 'orange' : 'momo');
                    }}
                    testID="pay-fees-phone"
                  />
                  <TextInput
                    mode="outlined"
                    label={t('wallet.amount')}
                    keyboardType="number-pad"
                    placeholder={String(d.balance)}
                    value={amount}
                    onChangeText={(v) => setAmount(v.replace(/\D/g, ''))}
                    testID="pay-fees-amount"
                  />
                  {d.pending ? <Text variant="bodySmall">{t('payfees.pending', { amount: formatXAF(d.pending.amount) })}</Text> : null}
                  {error ? <HelperText type="error" testID="pay-fees-error">{error}</HelperText> : null}
                  <Button mode="contained" icon="cash-fast" onPress={pay} testID="pay-fees-pay">
                    {t('payfees.pay', { amount: formatXAF(n || 0) })}
                  </Button>
                </>
              ) : null}
              {phase === 'waiting' ? (
                <Card mode="contained" testID="pay-fees-waiting">
                  <Card.Content style={{ gap: 8 }}>
                    <ActivityIndicator />
                    <Text>{hint ?? t('payfees.waiting')}</Text>
                  </Card.Content>
                </Card>
              ) : null}
              {phase === 'done' && result ? (
                <Card mode="contained" testID={result.status === 'paid' ? 'pay-fees-success' : 'pay-fees-failed'}>
                  <Card.Title
                    title={t(`payfees.result.${result.status}`)}
                    subtitle={
                      result.status === 'paid'
                        ? t('payfees.receipt', { number: result.receipt_number ?? '', balance: formatXAF(result.balance ?? 0) })
                        : result.status === 'pending'
                          ? t('payfees.still_pending')
                          : t('payfees.failed_hint')
                    }
                  />
                  <Card.Actions>
                    {result.status !== 'paid' ? (
                      <Button
                        onPress={() => {
                          setPhase('form');
                          info.reload();
                        }}
                        testID="pay-fees-retry"
                      >
                        {t('common.retry')}
                      </Button>
                    ) : null}
                    <Button mode="contained" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
                      {t('common.close')}
                    </Button>
                  </Card.Actions>
                </Card>
              ) : null}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}
