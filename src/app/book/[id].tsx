import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, List, TextInput } from 'react-native-paper';

import { bookPage, bookToc } from '@/api/books';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { BookPageView } from '@/features/books/BookPageView';
import { useAsync } from '@/lib/useAsync';

/** Digital book: table of contents, or one page (?page=N) with audio and exercises. */
export default function BookScreen() {
  const { t } = useTranslation();
  const { id, page } = useLocalSearchParams<{ id: string; page?: string }>();
  const { centreId } = useActive();
  const pageNo = page ? Number(page) : null;
  const toc = useAsync(() => bookToc(id), [id], !!id);
  const pg = useAsync(() => bookPage(id, pageNo!), [id, pageNo], !!id && !!pageNo);
  const [jump, setJump] = useState('');
  const go = (n: number) => router.setParams({ page: String(n) });
  return (
    <Screen testID="book-screen" refreshing={pg.loading} onRefresh={pageNo ? pg.reload : toc.reload}>
      <Stack.Screen options={{ headerShown: true, title: toc.data?.title ?? t('books.title') }} />
      <Row>
        <TextInput
          mode="outlined"
          dense
          style={{ width: 120 }}
          keyboardType="number-pad"
          label={t('books.page')}
          value={jump}
          onChangeText={(v) => setJump(v.replace(/\D/g, ''))}
          onSubmitEditing={() => jump && go(Number(jump))}
          testID="book-jump"
        />
        <Button mode="contained-tonal" icon="book-open-page-variant" disabled={!jump} onPress={() => go(Number(jump))} testID="book-jump-go">
          {t('books.open_page')}
        </Button>
        {pageNo ? (
          <Button mode="text" icon="format-list-bulleted" onPress={() => router.setParams({ page: '' })} testID="book-toc">
            {t('books.toc')}
          </Button>
        ) : null}
      </Row>
      {pageNo ? (
        <AsyncView state={pg}>
          {(p) => (
            <>
              <BookPageView page={p} centreId={centreId} />
              <Row>
                {p.prev ? (
                  <Button icon="chevron-left" onPress={() => go(p.prev!)} testID="book-prev">
                    {t('books.page_short')} {p.prev}
                  </Button>
                ) : null}
                {p.next ? (
                  <Button icon="chevron-right" contentStyle={{ flexDirection: 'row-reverse' }} onPress={() => go(p.next!)} testID="book-next">
                    {t('books.page_short')} {p.next}
                  </Button>
                ) : null}
              </Row>
            </>
          )}
        </AsyncView>
      ) : (
        <AsyncView state={toc}>
          {(b) => (
            <>
              <SectionTitle>{`${b.level_label} · ${b.publisher ?? ''}`}</SectionTitle>
              {b.toc.length === 0 ? <EmptyState icon="book-open-blank-variant" title={t('books.no_pages')} /> : null}
              {b.toc.map((e) => (
                <List.Item
                  key={e.page_no}
                  testID={`toc-${e.page_no}`}
                  title={`${t('books.page_short')} ${e.page_no}${e.title ? ` · ${e.title}` : ''}`}
                  description={[e.label, e.exercises ? t('books.n_exercises', { count: e.exercises }) : null, e.media ? t('books.n_tracks', { count: e.media }) : null].filter(Boolean).join(' · ')}
                  left={(p) => <List.Icon {...p} icon="file-document-outline" />}
                  onPress={() => go(e.page_no)}
                />
              ))}
            </>
          )}
        </AsyncView>
      )}
    </Screen>
  );
}
