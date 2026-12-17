import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Text } from 'react-native-paper';

import { PROVIDER_LABELS, type TargetExam } from '@/api/exams';
import { StatusChip } from '@/components/ui';
import { formatDate, formatXAF } from '@/lib/format';

const REG_COLORS: Record<string, string> = { open: '#0F9D58', not_open: '#1565C0', closed: '#C62828' };

export function TargetExamCard({ target, onClear }: { target: TargetExam | null | undefined; onClear?: () => void }) {
  const { t } = useTranslation();
  if (!target || !target.target_date) return null;
  const days = target.days_left ?? 0;
  return (
    <Card mode="contained" testID="target-exam-card">
      <Card.Title
        title={t('exams.target.title', { level: target.level ?? '', provider: target.provider ? PROVIDER_LABELS[target.provider] ?? target.provider : '' })}
        subtitle={`${formatDate(target.target_date)}${target.city ? ` · ${target.city}` : ''}`}
      />
      <Card.Content>
        <Text variant="displaySmall" testID="target-countdown" style={{ fontWeight: '700' }}>
          {days >= 0 ? t('exams.target.days_left', { count: days }) : t('exams.target.past')}
        </Text>
        {target.registration_status ? (
          <StatusChip label={t(`exams.reg.${target.registration_status}`)} color={REG_COLORS[target.registration_status] ?? '#555'} />
        ) : null}
        {target.registration_end ? <Text variant="bodySmall">{t('exams.reg.until', { date: formatDate(target.registration_end) })}</Text> : null}
        {target.fee ? <Text variant="bodySmall">{formatXAF(target.fee)}</Text> : null}
        {target.session_status === 'removed' ? <Text style={{ color: '#C62828' }}>{t('exams.target.removed')}</Text> : null}
      </Card.Content>
      {onClear ? (
        <Card.Actions>
          <Button onPress={onClear} testID="target-clear">
            {t('exams.target.clear')}
          </Button>
        </Card.Actions>
      ) : null}
    </Card>
  );
}
