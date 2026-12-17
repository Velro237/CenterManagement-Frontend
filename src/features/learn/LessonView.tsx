import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, IconButton, List, Text } from 'react-native-paper';

import { type ContentItem, phraseText, phraseTranslation } from '@/api/learning';
import { SectionTitle } from '@/components/ui';
import { speak } from '@/lib/speech';

export function LessonView({ item }: { item: ContentItem }) {
  const { t, i18n } = useTranslation();
  const lang = item.language ?? 'de';
  const say = (text: string) => speak(text, lang);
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
                title={phraseText(e)}
                description={phraseTranslation(e, i18n.language, lang)}
                titleNumberOfLines={3}
                right={() => <IconButton icon="volume-high" accessibilityLabel={t('learn.listen')} onPress={() => say(phraseText(e))} />}
                onPress={() => say(phraseText(e))}
              />
            ))}
          </Card.Content>
        </Card>
      ))}
      {item.body.vocab?.length ? (
        <>
          <SectionTitle>{t('learn.vocab')}</SectionTitle>
          {item.body.vocab.map((v, i) => (
            <List.Item key={i} title={phraseText(v)} description={phraseTranslation(v, i18n.language, lang)} left={(p) => <List.Icon {...p} icon="translate" />} onPress={() => say(phraseText(v))} />
          ))}
        </>
      ) : null}
    </>
  );
}
