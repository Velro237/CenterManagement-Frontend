import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, IconButton, List, Text } from 'react-native-paper';

import type { ContentItem } from '@/api/learning';
import { SectionTitle } from '@/components/ui';
import { speakGerman } from '@/lib/speech';

export function LessonView({ item }: { item: ContentItem }) {
  const { t, i18n } = useTranslation();
  const tr = (x: { fr: string; en: string }) => (i18n.language === 'en' ? x.en : x.fr);
  return (
    <>
      {(item.body.sections ?? []).map((s, i) => (
        <Card key={i} mode="outlined" testID="lesson-section">
          <Card.Title title={s.heading} />
          <Card.Content>
            <Text>{s.text}</Text>
            {(s.examples ?? []).map((e, j) => (
              <List.Item
                key={j}
                title={e.de}
                description={i18n.language === 'de' ? undefined : tr(e)}
                titleNumberOfLines={3}
                right={() => <IconButton icon="volume-high" accessibilityLabel={t('learn.listen')} onPress={() => speakGerman(e.de)} />}
                onPress={() => speakGerman(e.de)}
              />
            ))}
          </Card.Content>
        </Card>
      ))}
      {item.body.vocab?.length ? (
        <>
          <SectionTitle>{t('learn.vocab')}</SectionTitle>
          {item.body.vocab.map((v, i) => (
            <List.Item key={i} title={v.de} description={tr(v)} left={(p) => <List.Icon {...p} icon="translate" />} onPress={() => speakGerman(v.de)} />
          ))}
        </>
      ) : null}
    </>
  );
}
