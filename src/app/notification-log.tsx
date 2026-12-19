import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Chip, HelperText, List } from 'react-native-paper';

import { type DeliveryRow, type DeliveryStatus, getDeliveryLog, retryDelivery } from '@/api/notify';
import { useActive } from '@/auth/AuthProvider';
import { EmptyState, Row, Screen, StatusChip } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

const PAGE = 30;
const STATUSES: DeliveryStatus[] = ['queued', 'sent', 'delivered', 'failed', 'skipped'];
export const STATUS_COLORS: Record<DeliveryStatus, string> = {
  queued: '#757575',
  sending: '#757575',
  sent: '#0B5FFF',
  delivered: '#0F9D58',
  failed: '#C62828',
  skipped: '#9E9E9E',
};
const ICON: Record<string, string> = { whatsapp: 'whatsapp', sms: 'message-text-outline', email: 'email-outline', push: 'bell-ring-outline' };

export default function NotificationLogScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const [status, setStatus] = useState<DeliveryStatus | null>(null);
  const [pages, setPages] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const state = useAsync(() => getDeliveryLog(centreId!, status, PAGE * pages, 0), [centreId, status, pages], !!centreId);
  const rows: DeliveryRow[] = state.data?.rows ?? [];
  return (
    <Screen testID="notification-log" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('notify.log_title') }} />
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {STATUSES.map((s) => (
          <Chip
            key={s}
            testID={`log-filter-${s}`}
            selected={status === s}
            onPress={() => {
              setPages(1);
              setStatus(status === s ? null : s);
            }}
          >
            {`${t(`notify.status.${s}`)} ${state.data?.counts?.[s] ?? 0}`}
          </Chip>
        ))}
      </Row>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {!state.loading && rows.length === 0 ? <EmptyState title={t('notify.log_empty')} icon="send-check-outline" /> : null}
      {rows.map((r) => (
        <List.Item
          key={r.id}
          testID={`log-row-${r.id}`}
          title={`${r.recipient} · ${t(`notify.kind.${r.kind}`)}`}
          description={[formatDateTime(r.created_at), r.body, r.last_error ? `${t('notify.error')}: ${r.last_error}` : null].filter(Boolean).join('\n')}
          descriptionNumberOfLines={4}
          left={(p) => <List.Icon {...p} icon={ICON[r.channel] ?? 'send'} />}
          right={() => (
            <Row>
              <StatusChip label={t(`notify.status.${r.status}`)} color={STATUS_COLORS[r.status]} />
              {r.status === 'failed' ? (
                <Button
                  compact
                  testID={`log-retry-${r.id}`}
                  onPress={async () => {
                    setError(null);
                    try {
                      await retryDelivery(r.id);
                      await state.reload();
                    } catch (e) {
                      setError(errorText(t, e));
                    }
                  }}
                >
                  {t('notify.retry')}
                </Button>
              ) : null}
            </Row>
          )}
        />
      ))}
      {rows.length >= PAGE * pages ? (
        <Button testID="log-more" onPress={() => setPages(pages + 1)}>
          {t('notify.more')}
        </Button>
      ) : null}
    </Screen>
  );
}
