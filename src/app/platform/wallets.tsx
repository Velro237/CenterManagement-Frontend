import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';

import { getPlatformWallets, providerBalance, resolvePayoutReview } from '@/api/wallet';
import { AsyncView, Row, Screen, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { formatDateTime, formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Super admin: what the merchant account owes the centres, the aggregator balance, payouts waiting for a manual check. */
export default function PlatformWalletsScreen() {
  const { t } = useTranslation();
  const w = useAsync(() => getPlatformWallets(), []);
  const [prov, setProv] = useState<{ balance: number | null; provider: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [reason, setReason] = useState<Record<string, string>>({});
  return (
    <Screen testID="platform-wallets" refreshing={w.loading} onRefresh={w.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('wallet.platform_title') }} />
      <AsyncView state={w}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard icon="scale-balance" label={t('wallet.owed')} value={formatXAF(d.total)} />
              <StatCard icon="timer-sand" label={t('wallet.open')} value={formatXAF(d.open_payouts)} />
              <StatCard
                testID="platform-provider-balance"
                icon="bank"
                label={t('wallet.provider_balance')}
                value={prov ? (prov.balance == null ? '–' : formatXAF(prov.balance)) : '…'}
                tone={prov?.balance != null ? (prov.balance >= d.total ? 'good' : 'bad') : undefined}
              />
            </StatGrid>
            <Button
              mode="outlined"
              icon="refresh"
              onPress={async () => {
                setMsg(null);
                try {
                  setProv(await providerBalance());
                } catch (e) {
                  setMsg((e as Error).message);
                }
              }}
              testID="platform-provider-check"
            >
              {t('wallet.check_provider')}
            </Button>
            {msg ? <HelperText type="error">{msg}</HelperText> : null}
            <SectionTitle>{t('wallet.review')}</SectionTitle>
            {d.review.length === 0 ? <Text variant="bodySmall">{t('wallet.no_review')}</Text> : null}
            {d.review.map((r) => (
              <Card key={r.id} mode="outlined" testID="platform-review">
                <Card.Title title={`${r.centre} · ${formatXAF(r.amount)}`} subtitle={`${t(`wallet.kind.${r.kind}`)} · ${r.phone} · ${formatDateTime(r.created_at)}`} />
                <Card.Content>
                  <TextInput dense mode="outlined" label={t('wallet.review_reason')} value={reason[r.id] ?? ''} onChangeText={(v) => setReason((x) => ({ ...x, [r.id]: v }))} />
                </Card.Content>
                <Card.Actions>
                  {[true, false].map((paid) => (
                    <Button
                      key={String(paid)}
                      disabled={!(reason[r.id] ?? '').trim()}
                      onPress={async () => {
                        await resolvePayoutReview(r.id, paid, reason[r.id]!.trim());
                        w.reload();
                      }}
                    >
                      {paid ? t('wallet.review_paid') : t('wallet.review_failed')}
                    </Button>
                  ))}
                </Card.Actions>
              </Card>
            ))}
            <SectionTitle>{t('wallet.centres')}</SectionTitle>
            {d.centres.map((c) => (
              <Row key={c.centre_id} style={{ justifyContent: 'space-between' }}>
                <Text>{c.name}</Text>
                <Text style={{ fontWeight: '700' }}>{formatXAF(c.balance)}</Text>
              </Row>
            ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
