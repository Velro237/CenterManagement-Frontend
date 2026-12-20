import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Checkbox, HelperText, TextInput } from 'react-native-paper';

import { getClass } from '@/api/classes';
import { createBookHomework, listTextbooks, textbookTree } from '@/api/textbooks';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';
import { parseDateInput, parseDateTimeInput } from '@/lib/format';


/** Homework for the next lesson: book → lesson → tick exercises → deadline (empty = start of the next lesson). */
export default function NewBookHomework() {
  const { t } = useTranslation();
  const { classId } = useLocalSearchParams<{ classId: string }>();
  const { centreId } = useActive();
  const cls = useAsync(() => getClass(classId), [classId], !!classId);
  const books = useAsync(() => listTextbooks(centreId!), [centreId], !!centreId);
  const [bookId, setBookId] = useState<string | null>(null);
  const own = (books.data?.books ?? []).find((b) => b.level_id && b.level_id === cls.data?.level_id);
  const book = bookId ?? own?.id ?? '';
  return (
    <Screen testID="book-homework-new">
      <Stack.Screen options={{ headerShown: true, title: t('textbooks.homework_new') }} />
      <AsyncView state={books}>
        {(d) =>
          d.books.length === 0 ? (
            <EmptyState title={t('textbooks.none')} />
          ) : (
            <>
              <Picker
                testID="hw-book"
                label={t('textbooks.book')}
                value={book}
                onChange={setBookId}
                options={d.books.map((b) => ({ value: b.id, label: b.title }))}
              />
              {book && classId ? <LessonPicker key={book} bookId={book} classId={classId} /> : null}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}

function LessonPicker({ bookId, classId }: { bookId: string; classId: string }) {
  const { t } = useTranslation();
  const tree = useAsync(() => textbookTree(bookId), [bookId]);
  const [lessonId, setLessonId] = useState('');
  return (
    <AsyncView state={tree}>
      {(b) => (
        <>
          <Picker
            testID="hw-lesson"
            label={t('textbooks.lesson')}
            value={lessonId}
            onChange={setLessonId}
            options={b.lessons.map((l) => ({ value: l.id, label: `${t('textbooks.lesson_n', { no: l.no })}${l.title ? ` · ${l.title}` : ''}` }))}
          />
          {lessonId ? <ExercisePicker key={lessonId} classId={classId} lesson={b.lessons.find((l) => l.id === lessonId)!} /> : null}
        </>
      )}
    </AsyncView>
  );
}

function ExercisePicker({ classId, lesson }: { classId: string; lesson: { exercises: { id: string; number: string; page: number | null; items: number }[] } }) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<string[]>([]);
  const [due, setDue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <SectionTitle>{t('textbooks.tick_exercises')}</SectionTitle>
      {lesson.exercises.map((x) => (
        <Checkbox.Item
          key={x.id}
          testID={`hw-ex-${x.number}`}
          label={`${t('textbooks.exercise_n', { no: x.number })}${x.page ? ` · ${t('textbooks.page_n', { page: x.page })}` : ''} · ${
            x.items ? t('textbooks.n_items', { count: x.items }) : t('textbooks.no_key')
          }`}
          disabled={!x.items}
          status={picked.includes(x.id) ? 'checked' : 'unchecked'}
          onPress={() => setPicked((p) => (p.includes(x.id) ? p.filter((y) => y !== x.id) : [...p, x.id]))}
        />
      ))}
      <TextInput mode="outlined" label={t('textbooks.deadline')} placeholder={`${t('common.date_dmy')} 08:00`} value={due} onChangeText={setDue} testID="hw-due" />
      <HelperText type="info">{t('textbooks.deadline_hint')}</HelperText>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button
        mode="contained"
        testID="hw-create"
        disabled={picked.length === 0 || busy || (!!due.trim() && !parseDue(due))}
        onPress={async () => {
          setBusy(true);
          setError(null);
          try {
            const d = parseDue(due);
            const iso = d ? `${d.date}T${d.time}:00+01:00` : null;
            const r = await createBookHomework(classId, picked, iso);
            router.replace(`/assignment/${r.id}`);
          } catch (e) {
            setError(errorText(t, e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {t('textbooks.give_homework')}
      </Button>
    </>
  );
}

/** Deadline typed as "31-12-2026 08:00" or just "31-12-2026" (08:00); ISO also accepted. */
function parseDue(v: string): { date: string; time: string } | null {
  const s = v.trim();
  if (!s) return null;
  const date = parseDateInput(s);
  return date ? { date, time: '08:00' } : parseDateTimeInput(s);
}
