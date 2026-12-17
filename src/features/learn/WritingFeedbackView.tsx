import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, List, ProgressBar, Text } from 'react-native-paper';

import type { WritingFeedback } from '@/api/learning';
import { SectionTitle } from '@/components/ui';

export function WritingFeedbackView({ f }: { f: WritingFeedback }) {
  const { t } = useTranslation();
  return (
    <>
      <Card mode="contained" testID="writing-feedback">
        <Card.Title title={t('writing.overall', { score: f.overall })} />
        <Card.Content>
          {(['task', 'coherence', 'vocabulary', 'grammar'] as const).map((k) => (
            <React.Fragment key={k}>
              <Text variant="labelMedium">
                {t(`writing.criteria.${k}`)} · {f.criteria[k]}/5
              </Text>
              <ProgressBar progress={f.criteria[k] / 5} style={{ marginBottom: 6 }} />
            </React.Fragment>
          ))}
        </Card.Content>
      </Card>
      <SectionTitle>{t('writing.corrected')}</SectionTitle>
      <Text testID="writing-corrected">{f.corrected_text}</Text>
      <SectionTitle>{t('writing.errors', { count: f.errors.length })}</SectionTitle>
      {f.errors.length === 0 ? <Text>{t('writing.no_errors')}</Text> : null}
      {f.errors.map((e, i) => (
        <List.Item
          key={i}
          testID="writing-error"
          title={`${e.original} → ${e.correction}`}
          titleNumberOfLines={3}
          description={e.explanation}
          descriptionNumberOfLines={4}
          left={(p) => <List.Icon {...p} icon="alert-circle-outline" color="#C62828" />}
          onPress={() => undefined}
        />
      ))}
      <SectionTitle>{t('writing.tips')}</SectionTitle>
      {f.tips.map((tip, i) => (
        <List.Item key={i} title={tip} titleNumberOfLines={4} left={(p) => <List.Icon {...p} icon="lightbulb-on-outline" />} onPress={() => undefined} />
      ))}
    </>
  );
}
