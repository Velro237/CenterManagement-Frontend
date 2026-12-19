import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Checkbox, Chip, Text, TextInput } from 'react-native-paper';

import { type BookPage, bookPage, classBooks } from '@/api/books';
import { AsyncView, Row } from '@/components/ui';
import { BlockView, MediaButtons } from '@/features/books/BookPageView';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

export interface BookSelection {
  bookId: string;
  bookTitle: string;
  page: number;
  ids: string[];
  nos: (string | null)[];
}

/** Teacher: choose a book of the class, type the page, tick the exercises. */
export function BookExercisePicker({ classId, onChange }: { classId: string; onChange: (s: BookSelection | null) => void }) {
  const { t } = useTranslation();
  const books = useAsync(() => classBooks(classId), [classId], !!classId);
  const [bookId, setBookId] = useState<string | null>(null);
  const [pageInput, setPageInput] = useState('');
  const [page, setPage] = useState<BookPage | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const book = books.data?.find((b) => b.id === bookId) ?? null;

  const emit = (ids: string[], p: BookPage | null = page) => {
    setPicked(ids);
    if (!book || !p || ids.length === 0) return onChange(null);
    const nos = p.exercises.filter((e) => ids.includes(e.id)).map((e) => e.exercise_no);
    onChange({ bookId: book.id, bookTitle: book.title, page: p.page_no, ids, nos });
  };
  const load = async () => {
    if (!bookId || !pageInput) return;
    setError(null);
    try {
      const p = await bookPage(bookId, Number(pageInput));
      setPage(p);
      emit(p.exercises.map((e) => e.id), p);
    } catch (e) {
      setError(errorText(t, e));
    }
  };

  return (
    <AsyncView state={books}>
      {(rows) =>
        rows.length === 0 ? (
          <Text testID="no-class-books">{t('books.none_for_class')}</Text>
        ) : (
          <View style={styles.gap}>
            <Row>
              {rows.map((b) => (
                <Chip
                  key={b.id}
                  icon="book-open-variant"
                  selected={b.id === bookId}
                  onPress={() => {
                    setBookId(b.id);
                    setPage(null);
                    emit([], null);
                  }}
                  testID={`pick-book-${b.id}`}
                >
                  {`${b.title}${b.for_level ? '' : ` (${b.level_label})`}`}
                </Chip>
              ))}
            </Row>
            {bookId ? (
              <Row>
                <TextInput
                  mode="outlined"
                  dense
                  style={styles.page}
                  keyboardType="number-pad"
                  label={t('books.page')}
                  value={pageInput}
                  onChangeText={(v) => setPageInput(v.replace(/\D/g, ''))}
                  onSubmitEditing={load}
                  testID="pick-page"
                />
                <Button mode="contained-tonal" icon="magnify" disabled={!pageInput} onPress={load} testID="pick-page-load">
                  {t('books.open_page')}
                </Button>
              </Row>
            ) : null}
            {error ? <Text style={styles.err}>{error}</Text> : null}
            {page ? (
              page.exercises.length === 0 ? (
                <Text testID="page-no-exercises">{t('books.page_no_exercises')}</Text>
              ) : (
                <>
                  {(page.body.blocks ?? []).slice(0, 2).map((b, i) => (
                    <BlockView key={i} b={b} />
                  ))}
                  <MediaButtons media={page.media} />
                  {page.exercises.map((e) => (
                    <Checkbox.Item
                      key={e.id}
                      testID={`pick-ex-${e.id}`}
                      status={picked.includes(e.id) ? 'checked' : 'unchecked'}
                      label={`${e.exercise_no ? `${t('books.ex_short')} ${e.exercise_no} · ` : ''}${e.title} (${t('assignments.questions', { count: e.questions })})`}
                      onPress={() => emit(picked.includes(e.id) ? picked.filter((x) => x !== e.id) : [...picked, e.id])}
                    />
                  ))}
                </>
              )
            ) : null}
          </View>
        )
      }
    </AsyncView>
  );
}

const styles = StyleSheet.create({ gap: { gap: 8 }, page: { width: 110 }, err: { color: '#C62828' } });
