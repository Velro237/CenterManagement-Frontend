import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, List, Text } from 'react-native-paper';

import type { Block, BookPage, PageMedia } from '@/api/books';
import { signedUrl } from '@/api/finance';
import { submitExercise } from '@/api/learning';
import { Row, SectionTitle } from '@/components/ui';
import { ExercisePlayer } from '@/features/learn/ExercisePlayer';
import { openUrlFrom } from '@/lib/open';

export function BlockView({ b }: { b: Block }) {
  const { i18n } = useTranslation();
  const ui = (i18n.language || 'fr').slice(0, 2);
  if (b.type === 'heading') return <Text variant="titleMedium">{b.text}</Text>;
  if (b.type === 'dialogue')
    return (
      <View style={styles.gap}>
        {b.lines.map((l, i) => (
          <Text key={i}>
            <Text style={styles.bold}>{l.speaker}: </Text>
            {l.text}
          </Text>
        ))}
      </View>
    );
  if (b.type === 'vocab')
    return (
      <View style={styles.gap}>
        {b.items.map((v, i) => (
          <Text key={i}>
            <Text style={styles.bold}>{v.de}</Text>
            {v[ui] && ui !== 'de' ? ` – ${v[ui]}` : ''}
          </Text>
        ))}
      </View>
    );
  return <Text style={styles.reading}>{b.text}</Text>;
}

export function MediaButtons({ media }: { media: PageMedia[] }) {
  const { t } = useTranslation();
  if (!media.length) return null;
  return (
    <Row>
      {media.map((m) => (
        <Button key={m.id} icon={m.kind === 'audio' ? 'play-circle' : 'image'} mode="outlined" testID={`media-${m.id}`} onPress={() => openUrlFrom(() => signedUrl('book_media', m.id))}>
          {m.code ? `${t('books.track')} ${m.code}` : (m.title ?? t('books.track'))}
        </Button>
      ))}
    </Row>
  );
}

/** One book page: content, audio tracks and the exercises (practice, scored on the server). */
export function BookPageView({ page, centreId }: { page: BookPage; centreId: string | null }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <View style={styles.gap} testID={`book-page-${page.page_no}`}>
      <Card mode="outlined">
        <Card.Title title={`${t('books.page_short')} ${page.page_no}${page.title ? ` · ${page.title}` : ''}`} subtitle={page.label ?? undefined} />
        <Card.Content style={styles.gap}>
          {(page.body.blocks ?? []).map((b, i) => (
            <BlockView key={i} b={b} />
          ))}
          {!page.exists ? <Text>{t('books.page_empty')}</Text> : null}
          <MediaButtons media={page.media} />
        </Card.Content>
      </Card>
      {page.exercises.length ? <SectionTitle>{t('books.exercises')}</SectionTitle> : null}
      {page.exercises.map((e) => (
        <Card key={e.id} mode="outlined" testID={`book-ex-${e.id}`}>
          <List.Item
            title={`${e.exercise_no ? `${t('books.ex_short')} ${e.exercise_no} · ` : ''}${e.title}`}
            description={`${t('assignments.questions', { count: e.questions })}${e.best_pct != null ? ` · ${Math.round(e.best_pct)} %` : ''}`}
            left={(p) => <List.Icon {...p} icon={open === e.id ? 'chevron-down' : 'chevron-right'} />}
            onPress={() => setOpen(open === e.id ? null : e.id)}
          />
          {open === e.id ? (
            <Card.Content style={styles.gap}>
              <ExercisePlayer item={{ skill: e.skill as never, body: e.body }} onSubmit={(a) => submitExercise(e.id, a, centreId)} />
            </Card.Content>
          ) : null}
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 8 },
  bold: { fontWeight: '700' },
  reading: { fontSize: 16, lineHeight: 24 },
});
