import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, List, TextInput } from 'react-native-paper';

import { adminBooks, adminSaveBook, BOOK_STATUS_COLORS } from '@/api/books';
import { getLevelCatalogue } from '@/api/classes';
import { AsyncView, EmptyState, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';
import { useAsync } from '@/lib/useAsync';

/** Platform: digital books (create, open, status). */
export default function PlatformBooksScreen() {
  const { t, i18n } = useTranslation();
  const ui = (i18n.language || 'fr').slice(0, 2);
  const books = useAsync(() => adminBooks(), []);
  const cat = useAsync(() => getLevelCatalogue(), []);
  const [f, setF] = useState({ title: '', publisher: '', language: 'de', scheme: '', level_key: '' });
  const a = useAction();
  const lang = cat.data?.languages.find((l) => l.code === f.language);
  const scheme = f.scheme || lang?.default_scheme || 'cefr';
  const custom = cat.data?.schemes.find((s) => s.code === scheme)?.custom ?? false;
  const items = (cat.data?.items ?? []).filter((i) => i.scheme === scheme);
  return (
    <Screen testID="platform-books" refreshing={books.loading} onRefresh={books.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('books.platform_title') }} />
      <Card mode="outlined">
        <Card.Title title={t('books.new_book')} subtitle={t('books.new_book_hint')} subtitleNumberOfLines={2} />
        <Card.Content style={{ gap: 8 }}>
          <TextInput mode="outlined" label={t('books.book_title')} value={f.title} onChangeText={(v) => setF((x) => ({ ...x, title: v }))} testID="book-title" />
          <TextInput mode="outlined" label={t('books.publisher')} value={f.publisher} onChangeText={(v) => setF((x) => ({ ...x, publisher: v }))} testID="book-publisher" />
          <Row>
            <Picker
              testID="book-language"
              label={t('classes.language')}
              value={f.language}
              onChange={(v) => setF((x) => ({ ...x, language: v, scheme: '', level_key: '' }))}
              options={(cat.data?.languages ?? []).map((l) => ({ value: l.code, label: l.names[ui] ?? l.code }))}
            />
            <Picker
              testID="book-scheme"
              label={t('classes.scheme')}
              value={scheme}
              onChange={(v) => setF((x) => ({ ...x, scheme: v, level_key: '' }))}
              options={(cat.data?.schemes ?? []).map((s) => ({ value: s.code, label: s.names[ui] ?? s.code }))}
            />
            {custom ? null : (
              <Picker testID="book-level" label={t('common.level')} value={f.level_key} onChange={(v) => setF((x) => ({ ...x, level_key: v }))} options={items.map((i) => ({ value: i.key, label: i.label }))} />
            )}
          </Row>
          {custom ? <TextInput mode="outlined" label={t('classes.level_key')} value={f.level_key} onChangeText={(v) => setF((x) => ({ ...x, level_key: v }))} testID="book-level-custom" /> : null}
          {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
          <Button
            mode="contained"
            icon="book-plus"
            testID="book-create"
            loading={a.busy}
            disabled={a.busy || f.title.trim().length < 2 || !f.level_key.trim()}
            onPress={async () => {
              const id = await a.run(() => adminSaveBook({ title: f.title.trim(), publisher: f.publisher.trim() || null, language: f.language, scheme, level_key: f.level_key.trim() }));
              if (id) router.push(`/platform/book/${id}`);
            }}
          >
            {t('common.add')}
          </Button>
        </Card.Content>
      </Card>
      <SectionTitle>{t('books.all_books')}</SectionTitle>
      <AsyncView state={books}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon="bookshelf" title={t('books.none')} />
          ) : (
            <>
              {rows.map((b) => (
                <List.Item
                  key={b.id}
                  testID={`admin-book-${b.id}`}
                  title={`${b.title}${b.subtitle ? ` – ${b.subtitle}` : ''}`}
                  description={[b.level_label, b.publisher, t('books.n_pages', { count: b.pages }), t('books.n_exercises', { count: b.exercises }), t('books.n_centres', { count: b.centres ?? 0 })]
                    .filter(Boolean)
                    .join(' · ')}
                  descriptionNumberOfLines={2}
                  left={(p) => <List.Icon {...p} icon="book-open-variant" />}
                  right={() => <StatusChip label={t(`books.status.${b.status}`)} color={BOOK_STATUS_COLORS[b.status]} />}
                  onPress={() => router.push(`/platform/book/${b.id}`)}
                />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
