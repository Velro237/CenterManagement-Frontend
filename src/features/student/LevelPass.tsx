import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Button, Card, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { getLevel, startLevelPass, waitForPass, type PassStatus } from '@/api/student';
import { openPaymentPage } from '@/lib/paymentPage';
import { AsyncView, Screen } from '@/components/ui';
import { formatDate, formatXAF, normalizePhone } from '@/lib/format';
import { ApiError } from '@/lib/functions';
import { useAsync } from '@/lib/useAsync';
import { levelLabel } from '@/lib/levels';
import { errorText } from '@/lib/errors';

type Phase = 'form' | 'waiting' | 'paid' | 'failed';

export function LevelPass({ levelId, pollMs }: { levelId: string; pollMs?: number }) {
  const { t } = useTranslation();
  const level = useAsync(() => getLevel(levelId), [levelId], !!levelId);
  const [method, setMethod] = useState<'momo' | 'orange'>('momo');
  const [phone, setPhone] = useState('');
  const [phase, setPhase] = useState<Phase>('form');
  const [result, setResult] = useState<PassStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pay = async () => {
    setError(null);
    const p = phone.trim() ? normalizePhone(phone) : '';
    if (p && !/^\+?237[0-9]{9}$/.test(p)) {
      setError(t('pass.phone_invalid'));
      return;
    }
    setPhase('waiting');
    try {
      const started = await startLevelPass(levelId, p || undefined);
      await openPaymentPage(started.redirect_url);
      const s = await waitForPass(started.payment_id, { intervalMs: pollMs });
      setResult(s);
      setPhase(s.status === 'paid' ? 'paid' : 'failed');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : errorText(t, e));
      setPhase('form');
    }
  };

  return (
    <Screen testID="level-pass">
      <AsyncView state={level}>
        {(l) => (
          <>
            <Card mode="outlined">
              <Card.Title title={t('pass.title', { level: levelLabel(t, l) })} subtitle={formatXAF(l.price_app_pass)} />
              <Card.Content>
                <Text>{t('pass.includes')}</Text>
                <Text variant="bodySmall">{t('pass.mock_notice')}</Text>
              </Card.Content>
            </Card>
            {phase === 'form' ? (
              <>
                <SegmentedButtons
                  value={method}
                  onValueChange={(v) => setMethod(v as 'momo' | 'orange')}
                  buttons={[
                    { value: 'momo', label: 'MTN MoMo', icon: 'cellphone' },
                    { value: 'orange', label: 'Orange Money', icon: 'cellphone' },
                  ]}
                />
                <TextInput mode="outlined" label={t('pass.phone')} keyboardType="phone-pad" value={phone} onChangeText={setPhone} testID="pass-phone" placeholder="6XX XX XX XX" />
                {error ? <HelperText type="error" testID="pass-error">{error}</HelperText> : null}
                <Button mode="contained" icon="cash-fast" onPress={pay} testID="pass-pay">
                  {t('pass.pay', { price: formatXAF(l.price_app_pass) })}
                </Button>
              </>
            ) : null}
            {phase === 'waiting' ? (
              <Card mode="contained" testID="pass-waiting">
                <Card.Content>
                  <ActivityIndicator />
                  <Text>{t('pass.waiting')}</Text>
                </Card.Content>
              </Card>
            ) : null}
            {phase === 'paid' ? (
              <Card mode="contained" testID="pass-success">
                <Card.Title title={t('pass.success')} subtitle={t('pass.active_until', { date: formatDate(result?.app_pass?.expires_at) })} />
                <Card.Actions>
                  <Button mode="contained" onPress={() => (router.canGoBack() ? router.back() : router.replace('/learn'))} testID="pass-go-learn">
                    {t('pass.start_learning')}
                  </Button>
                </Card.Actions>
              </Card>
            ) : null}
            {phase === 'failed' ? (
              <Card mode="contained" testID="pass-failed">
                <Card.Title title={t('pass.failed')} subtitle={t('pass.failed_hint')} />
                <Card.Actions>
                  <Button onPress={() => setPhase('form')} testID="pass-retry">
                    {t('common.retry')}
                  </Button>
                </Card.Actions>
              </Card>
            ) : null}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
