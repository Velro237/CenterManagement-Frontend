import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, HelperText, Text } from 'react-native-paper';

import { formatSchedule } from '@/api/classes';
import { cancelIntakeRequest, myIntakes, requestIntake, STATE_COLOR, startsIn, type MyBatch } from '@/api/intakes';
import { Row, StatusChip } from '@/components/ui';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/**
 * Student (own) or guardian (studentId): next batches of the next level, e.g. "A2 · next start 1 Feb",
 * with free seats and a button to ask the secretariat for a seat. Hidden when nothing is planned.
 */
export function NextIntakeCard({ centreId, studentId }: { centreId: string; studentId?: string }) {
  const { t } = useTranslation();
  const state = useAsync(() => myIntakes(centreId, studentId), [centreId, studentId], !!centreId);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const d = state.data;
  if (!d || (!d.batches.length && !d.other_levels.length)) return null;
  const request = d.requests.find((r) => r.status === 'waiting');
  const act = async (b: MyBatch) => {
    setBusy(b.id);
    setErr(null);
    try {
      if (b.requested && request) await cancelIntakeRequest(request.id);
      else await requestIntake(b.id, studentId);
      await state.reload();
    } catch (e) {
      setErr(errorText(t, e));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Card mode="outlined" testID="next-intake-card">
      <Card.Title title={t('intake.my_title')} subtitle={d.next_level ? t('intake.my_next_level', { level: d.next_level.label }) : undefined} />
      <Card.Content style={{ gap: 8 }}>
        {d.batches.length === 0 ? <Text testID="next-intake-none">{t('intake.my_none')}</Text> : null}
        {d.batches.map((b) => (
          <View key={b.id} style={{ gap: 2 }} testID={`next-intake-${b.id}`}>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <Text variant="titleSmall" style={{ flexShrink: 1 }}>
                {t('intake.start_on', { date: formatDate(b.start_date) })} · {startsIn(t, b.days_to_start)}
              </Text>
              <StatusChip label={t(`intake.state.${b.state}`)} color={STATE_COLOR[b.state]} />
            </Row>
            <Text variant="bodySmall">{[b.name, b.slot ?? formatSchedule(b.schedule), b.room, b.teacher].filter(Boolean).join(' · ')}</Text>
            {b.enrolled ? (
              <Text variant="bodySmall" style={{ color: STATE_COLOR.open }} testID={`next-intake-enrolled-${b.id}`}>
                {t('intake.my_enrolled')}
              </Text>
            ) : (
              <Button
                compact
                mode={b.requested ? 'outlined' : 'contained-tonal'}
                icon={b.requested ? 'check' : 'hand-wave'}
                style={{ alignSelf: 'flex-start' }}
                loading={busy === b.id}
                testID={`next-intake-request-${b.id}`}
                onPress={() => act(b)}
              >
                {b.requested ? t('intake.my_requested') : b.state === 'full' ? t('intake.my_request_wait') : t('intake.my_request')}
              </Button>
            )}
          </View>
        ))}
        {request && !d.batches.some((b) => b.requested) ? (
          <Text variant="bodySmall">{t('intake.my_request_open', { level: request.level })}</Text>
        ) : null}
        {d.other_levels.length ? (
          <Text variant="bodySmall" testID="next-intake-others">
            {t('intake.other_levels')}: {d.other_levels.map((o) => `${o.label} ${formatDate(o.next_start)}`).join(' · ')}
          </Text>
        ) : null}
        {err ? <HelperText type="error">{err}</HelperText> : null}
      </Card.Content>
    </Card>
  );
}
