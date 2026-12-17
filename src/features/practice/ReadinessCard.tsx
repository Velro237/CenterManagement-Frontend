import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Card, ProgressBar, Text } from 'react-native-paper';

import type { Readiness } from '@/api/practice';
import { StatusChip } from '@/components/ui';

const SKILLS = ['horen', 'lesen', 'schreiben', 'sprechen'] as const;

export function readinessColor(score: number | null): string {
  if (score == null) return '#9E9E9E';
  return score >= 70 ? '#0F9D58' : score >= 60 ? '#F9A825' : '#C62828';
}

/** Per-skill exam readiness (mock 60 % + practice 40 %). Shown to students, parents and teachers. */
export function ReadinessCard({ r, testID = 'readiness-card' }: { r: Readiness; testID?: string }) {
  const { t } = useTranslation();
  return (
    <Card mode="outlined" testID={testID}>
      <Card.Title
        title={t('readiness.title', { level: r.level })}
        subtitle={r.overall == null ? t('readiness.no_data') : t('readiness.overall', { pct: r.overall })}
        right={() => (
          <View style={{ marginRight: 12 }}>
            <StatusChip label={r.ready ? t('readiness.ready') : r.complete ? t('readiness.not_yet') : t('readiness.incomplete')} color={r.ready ? '#0F9D58' : '#F9A825'} />
          </View>
        )}
      />
      <Card.Content style={{ gap: 8 }}>
        {SKILLS.map((s) => {
          const v = r.skills[s]?.score ?? null;
          return (
            <View key={s} testID={`readiness-${s}`}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text>{t(`mock.module.${s}`)}</Text>
                <Text style={{ color: readinessColor(v), fontWeight: '700' }}>{v == null ? '–' : `${v} %`}</Text>
              </View>
              <ProgressBar progress={(v ?? 0) / 100} color={readinessColor(v)} />
            </View>
          );
        })}
        {r.last_mock ? <Text variant="bodySmall">{t('readiness.last_mock', { pct: r.last_mock.total_pct })}</Text> : <Text variant="bodySmall">{t('readiness.do_mock')}</Text>}
      </Card.Content>
    </Card>
  );
}
