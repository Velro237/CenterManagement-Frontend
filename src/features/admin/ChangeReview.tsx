import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

import { diffFields, PROVIDER_LABELS, type ExamChange, type ExamPayload } from '@/api/exams';
import { StatusChip } from '@/components/ui';
import { formatDate, formatXAF } from '@/lib/format';

const TYPE_COLORS = { new: '#0F9D58', changed: '#B45309', removed: '#C62828' } as const;

function fmt(k: keyof ExamPayload, v: unknown): string {
  if (v === null || v === undefined || v === '') return '–';
  if (k === 'fee') return formatXAF(Number(v));
  if (k === 'exam_date' || k === 'registration_start' || k === 'registration_end') return formatDate(String(v));
  return String(v);
}

export function ChangeCard({ c, onReview, busy }: { c: ExamChange; onReview: (approve: boolean) => void; busy?: boolean }) {
  const { t } = useTranslation();
  const p = c.payload;
  const changed = diffFields(c.previous, p);
  const fields: (keyof ExamPayload)[] = c.change_type === 'removed' ? ['exam_date'] : ['exam_date', 'registration_start', 'registration_end', 'venue', 'fee'];
  return (
    <Card mode="outlined" testID={`change-${c.id}`}>
      <Card.Title
        title={`${PROVIDER_LABELS[p.provider] ?? p.provider} ${p.level} · ${p.city}`}
        subtitle={c.source?.name ?? ''}
        right={() => <StatusChip label={t(`admin.change.${c.change_type}`)} color={TYPE_COLORS[c.change_type]} />}
      />
      <Card.Content>
        {fields.map((k) => {
          const isDiff = changed.includes(k);
          return (
            <View key={k} style={styles.line}>
              <Text variant="labelMedium" style={styles.key}>
                {t(`admin.field.${k}`)}
              </Text>
              {isDiff ? (
                <Text testID={`diff-${c.id}-${k}`}>
                  <Text style={styles.old}>{fmt(k, c.previous?.[k])}</Text>
                  {'  →  '}
                  <Text style={styles.new}>{fmt(k, p[k])}</Text>
                </Text>
              ) : (
                <Text>{fmt(k, p[k])}</Text>
              )}
            </View>
          );
        })}
      </Card.Content>
      <Card.Actions>
        <Button icon="close" onPress={() => onReview(false)} disabled={busy} testID={`change-reject-${c.id}`}>
          {t('admin.reject')}
        </Button>
        <Button mode="contained" icon="check" onPress={() => onReview(true)} disabled={busy} testID={`change-approve-${c.id}`}>
          {t('admin.approve')}
        </Button>
      </Card.Actions>
    </Card>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: 8, paddingVertical: 2, flexWrap: 'wrap' },
  key: { minWidth: 150, opacity: 0.7 },
  old: { textDecorationLine: 'line-through', color: '#C62828' },
  new: { color: '#0F9D58', fontWeight: '700' },
});
