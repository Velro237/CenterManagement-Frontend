import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Text } from 'react-native-paper';

import { type PracticeBrief, wrongLabel } from '@/api/tutors';
import { formatDate } from '@/lib/format';

/** Summary before a practice session: last assignment or last test of the course. */
export function PracticeBriefCard({ brief }: { brief: PracticeBrief }) {
  const { t } = useTranslation();
  if (!brief.source) {
    return (
      <Card mode="outlined" testID="practice-brief">
        <Card.Title title={t('tutor.brief')} />
        <Card.Content>
          <Text>{t('tutor.brief_none')}</Text>
        </Card.Content>
      </Card>
    );
  }
  return (
    <Card mode="outlined" testID="practice-brief">
      <Card.Title
        title={`${t(brief.source === 'assignment' ? 'tutor.brief_assignment' : 'tutor.brief_test')} : ${brief.title}`}
        subtitle={brief.date ? formatDate(brief.date) : undefined}
      />
      <Card.Content style={{ gap: 4 }}>
        <Text testID="brief-done">{t('tutor.brief_done', { done: brief.done ?? 0, total: brief.total })}</Text>
        {brief.average_pct != null ? <Text testID="brief-average">{t('tutor.brief_average', { pct: brief.average_pct })}</Text> : null}
        {brief.top_wrong?.length ? (
          <Text testID="brief-wrong">
            {t(brief.source === 'assignment' ? 'tutor.brief_top_wrong' : 'tutor.brief_weak_topics')} : {brief.top_wrong.map(wrongLabel).join(' · ')}
          </Text>
        ) : null}
        {brief.below?.length ? (
          <Text testID="brief-below">
            {t('tutor.brief_below', { pct: brief.threshold ?? 50 })} : {brief.below.map((b) => `${b.student} (${b.pct} %)`).join(', ')}
          </Text>
        ) : null}
        {brief.missing?.length ? <Text>{t('tutor.brief_missing')} : {brief.missing.join(', ')}</Text> : null}
      </Card.Content>
    </Card>
  );
}
