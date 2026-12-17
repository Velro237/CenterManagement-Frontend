import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, List, Text } from 'react-native-paper';

import { getSystemHealth, resolveEvent } from '@/api/polish';
import { AsyncView, Screen, SectionTitle, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

const STATUS: Record<string, string> = { ok: '#0F9D58', error: '#C62828', empty: '#B45309', never: '#757575' };

/** Super admin home: failed fetches/payments, AI cost, open system events, cron runs. */
export function SystemHealth({ header }: { header?: React.ReactNode } = {}) {
  const { t } = useTranslation();
  const h = useAsync(() => getSystemHealth(), []);
  return (
    <Screen testID="health-screen" refreshing={h.loading} onRefresh={h.reload}>
      {header}
      <Text variant="headlineSmall">{t('health.title')}</Text>
      <AsyncView state={h}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard label={t('health.fetch_errors')} value={d.sources.filter((s) => s.active && s.last_status === 'error').length} icon="cloud-alert" tone={d.sources.some((s) => s.active && s.last_status === 'error') ? 'bad' : 'good'} testID="health-fetch-errors" />
              <StatCard label={t('health.pending_changes')} value={d.pending_exam_changes} icon="calendar-alert" tone={d.pending_exam_changes ? 'warn' : 'good'} />
              <StatCard label={t('health.payments_failed')} value={d.payments_failed_7d} icon="cash-remove" tone={d.payments_failed_7d ? 'bad' : 'good'} />
              <StatCard label={t('health.payments_pending')} value={d.payments_pending} icon="timer-sand" tone={d.payments_pending ? 'warn' : 'good'} />
              <StatCard label={t('health.ai_today')} value={`$${d.ai_cost_today_usd}`} icon="robot" />
              <StatCard label={t('health.ai_30d')} value={`$${d.ai_cost_30d_usd}`} icon="robot-outline" testID="health-ai-30d" />
            </StatGrid>
            {d.pending_exam_changes ? (
              <Button mode="contained-tonal" icon="arrow-right" onPress={() => router.push('/platform/exams')} style={{ alignSelf: 'flex-start' }}>
                {t('health.review_changes')}
              </Button>
            ) : null}
            <SectionTitle>{t('health.sources')}</SectionTitle>
            {d.sources.map((s) => (
              <List.Item key={s.id} title={s.name} description={[s.last_fetched_at ? formatDateTime(s.last_fetched_at) : t('health.never'), s.last_error].filter(Boolean).join(' · ')} right={() => <StatusChip label={s.last_status} color={STATUS[s.last_status] ?? '#757575'} />} />
            ))}
            <SectionTitle>{t('health.ai_by_centre')}</SectionTitle>
            {d.ai_by_centre.length === 0 ? <Text variant="bodySmall">{t('health.none')}</Text> : null}
            {d.ai_by_centre.map((a, i) => (
              <List.Item key={i} title={`${a.centre ?? t('health.platform')} · ${a.feature}`} description={t('health.calls', { count: a.calls })} right={() => <Text>${a.cost}</Text>} />
            ))}
            <SectionTitle>{t('health.events')}</SectionTitle>
            {d.events.length === 0 ? <Text variant="bodySmall">{t('health.none')}</Text> : null}
            {d.events.map((e) => (
              <Card key={e.id} mode="outlined" testID="health-event">
                <Card.Title title={e.kind} subtitle={formatDateTime(e.created_at)} right={() => <StatusChip label={e.severity} color={e.severity === 'error' ? '#C62828' : '#F9A825'} />} rightStyle={{ marginRight: 12 }} />
                <Card.Actions>
                  <Button
                    onPress={async () => {
                      await resolveEvent(e.id);
                      await h.reload();
                    }}
                  >
                    {t('health.resolve')}
                  </Button>
                </Card.Actions>
              </Card>
            ))}
            <SectionTitle>{t('health.cron')}</SectionTitle>
            {d.cron.map((c) => (
              <List.Item key={c.jobname} title={`${c.jobname} (${c.schedule})`} description={c.last_run ? `${formatDateTime(c.last_run)} · ${c.last_status}` : t('health.never')} />
            ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
