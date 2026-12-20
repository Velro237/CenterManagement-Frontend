import * as DocumentPicker from 'expo-document-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, HelperText, IconButton, List, Text, TextInput } from 'react-native-paper';

import {
  type ExerciseKind,
  importKeys,
  keyRowsFromTable,
  keyText,
  lessonAudioUrl,
  parseKeyText,
  removeExercise,
  saveExercise,
  saveLesson,
  type TextbookTree,
  textbookTree,
  type TreeExercise,
  type TreeLesson,
  uploadLessonAudio,
} from '@/api/textbooks';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle } from '@/components/ui';
import { openUrlFrom } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

const KINDS: ExerciseKind[] = ['choice', 'gap', 'matching'];

/** One textbook: lessons, exercise numbers, the centre's key per exercise, lesson audio, key import. */
export default function TextbookScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tree = useAsync(() => textbookTree(id), [id], !!id);
  return (
    <Screen testID="textbook-screen" refreshing={tree.loading} onRefresh={tree.reload}>
      <Stack.Screen options={{ headerShown: true, title: tree.data?.title ?? t('textbooks.title') }} />
      <AsyncView state={tree}>{(b) => <BookBody b={b} reload={tree.reload} />}</AsyncView>
    </Screen>
  );
}

function BookBody({ b, reload }: { b: TextbookTree; reload: () => void }) {
  const { t } = useTranslation();
  return (
    <>
      <Text variant="bodySmall">{[b.publisher, b.isbn].filter(Boolean).join(' · ')}</Text>
      {b.can_edit ? <ImportCard bookId={b.id} onDone={reload} /> : null}
      {b.lessons.map((l) => (
        <LessonCard key={l.id} l={l} canEdit={b.can_edit} onChanged={reload} />
      ))}
      {b.can_edit ? <NewLesson key={b.lessons.length} bookId={b.id} next={Math.max(0, ...b.lessons.map((l) => l.no)) + 1} onSaved={reload} /> : null}
      {!b.can_edit ? <HelperText type="info">{t('textbooks.read_only')}</HelperText> : null}
    </>
  );
}

function ImportCard({ bookId, onDone }: { bookId: string; onDone: () => void }) {
  const { t } = useTranslation();
  const [msg, setMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  return (
    <Card mode="outlined">
      <Card.Title title={t('textbooks.import')} subtitle={t('textbooks.import_hint')} subtitleNumberOfLines={3} />
      <Card.Actions>
        <Button
          icon="file-upload-outline"
          testID="textbook-import"
          onPress={async () => {
            setMsg(null);
            setErrors([]);
            const r = await DocumentPicker.getDocumentAsync({
              type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
              copyToCacheDirectory: true,
            });
            if (r.canceled || !r.assets[0]) return;
            const a = r.assets[0];
            try {
              const buf = a.file ? await a.file.arrayBuffer() : await (await fetch(a.uri)).arrayBuffer();
              const { readTable } = await import('@/lib/sheet');
              const { rows, missing } = keyRowsFromTable(readTable(a.name, new Uint8Array(buf)));
              if (missing.length) return setErrors([t('textbooks.import_missing', { cols: missing.join(', ') })]);
              const res = await importKeys(bookId, rows);
              if (!res.ok) return setErrors(res.errors.slice(0, 10).map((e) => t('textbooks.import_row', { row: e.row, error: e.error })));
              setMsg(t('textbooks.imported', { items: res.items, lessons: res.lessons_created, exercises: res.exercises_created }));
              onDone();
            } catch (e) {
              setErrors([errorText(t, e)]);
            }
          }}
        >
          {t('textbooks.import_file')}
        </Button>
      </Card.Actions>
      {msg ? (
        <HelperText type="info" testID="textbook-import-msg">
          {msg}
        </HelperText>
      ) : null}
      {errors.map((e, i) => (
        <HelperText key={i} type="error">
          {e}
        </HelperText>
      ))}
    </Card>
  );
}

function LessonCard({ l, canEdit, onChanged }: { l: TreeLesson; canEdit: boolean; onChanged: () => void }) {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Card mode="outlined" testID={`lesson-${l.no}`}>
      <Card.Title
        title={`${t('textbooks.lesson_n', { no: l.no })}${l.title ? ` · ${l.title}` : ''}`}
        subtitle={t('textbooks.n_exercises', { count: l.exercises.length })}
        right={(p) => <IconButton {...p} icon={open ? 'chevron-up' : 'chevron-down'} onPress={() => setOpen((o) => !o)} testID={`lesson-toggle-${l.no}`} />}
      />
      {open ? (
        <Card.Content style={{ gap: 8 }}>
          <Row>
            {l.audio_path ? (
              <Button icon="headphones" onPress={() => openUrlFrom(() => lessonAudioUrl(l.audio_path!))}>
                {t('textbooks.listen')}
              </Button>
            ) : null}
            {canEdit && centreId ? (
              <Button
                icon="upload"
                testID={`lesson-audio-${l.no}`}
                onPress={async () => {
                  setError(null);
                  const r = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
                  if (r.canceled || !r.assets[0]) return;
                  const a = r.assets[0];
                  try {
                    const body = a.file ?? (await (await fetch(a.uri)).blob());
                    await uploadLessonAudio(centreId, l.id, { name: a.name, body, type: a.mimeType ?? undefined });
                    onChanged();
                  } catch (e) {
                    setError(errorText(t, e));
                  }
                }}
              >
                {l.audio_path ? t('textbooks.replace_audio') : t('textbooks.add_audio')}
              </Button>
            ) : null}
          </Row>
          {error ? <HelperText type="error">{error}</HelperText> : null}
          {l.exercises.map((x) => (
            <ExerciseEditor key={`${x.id}:${keyText(x.key)}:${x.options.join(',')}`} lessonId={l.id} x={x} canEdit={canEdit} onSaved={onChanged} />
          ))}
          {canEdit ? <ExerciseEditor key={`new-${l.exercises.length}`} lessonId={l.id} canEdit onSaved={onChanged} /> : null}
        </Card.Content>
      ) : null}
    </Card>
  );
}

function ExerciseEditor({ lessonId, x, canEdit, onSaved }: { lessonId: string; x?: TreeExercise; canEdit: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const [number, setNumber] = useState(x?.number ?? '');
  const [page, setPage] = useState(x?.page ? String(x.page) : '');
  const [kind, setKind] = useState<ExerciseKind>(x?.kind ?? 'gap');
  const [options, setOptions] = useState((x?.options ?? []).join(', '));
  const [key, setKey] = useState(keyText(x?.key));
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(!x);
  const testBase = x ? `ex-${x.number}` : 'ex-new';
  if (x && !editing)
    return (
      <List.Item
        testID={testBase}
        title={`${t('textbooks.exercise_n', { no: x.number })}${x.page ? ` · ${t('textbooks.page_n', { page: x.page })}` : ''}`}
        description={`${t(`textbooks.kind.${x.kind}`)} · ${x.items ? t('textbooks.n_items', { count: x.items }) : t('textbooks.no_key')}`}
        left={(p) => <List.Icon {...p} icon={x.items ? 'key-variant' : 'key-remove'} />}
        right={() => (canEdit ? <IconButton icon="pencil" testID={`${testBase}-edit`} onPress={() => setEditing(true)} /> : null)}
      />
    );
  if (!canEdit) return null;
  const parsed = parseKeyText(key);
  return (
    <Card mode="contained" testID={`${testBase}-form`}>
      <Card.Content style={{ gap: 6 }}>
        <Row>
          <TextInput
            dense
            mode="outlined"
            style={{ width: 100 }}
            label={t('textbooks.exercise')}
            value={number}
            onChangeText={setNumber}
            testID={`${testBase}-number`}
          />
          <TextInput
            dense
            mode="outlined"
            style={{ width: 80 }}
            label={t('textbooks.page')}
            keyboardType="number-pad"
            value={page}
            onChangeText={(v) => setPage(v.replace(/\D/g, ''))}
          />
        </Row>
        <Row style={{ flexWrap: 'wrap' }}>
          {KINDS.map((k) => (
            <Chip key={k} compact selected={kind === k} onPress={() => setKind(k)} testID={`${testBase}-kind-${k}`}>
              {t(`textbooks.kind.${k}`)}
            </Chip>
          ))}
        </Row>
        {kind !== 'gap' ? (
          <TextInput
            dense
            mode="outlined"
            label={t('textbooks.options')}
            placeholder="a, b, c"
            value={options}
            onChangeText={setOptions}
            testID={`${testBase}-options`}
          />
        ) : null}
        <TextInput
          mode="outlined"
          multiline
          numberOfLines={4}
          label={t('textbooks.key')}
          placeholder={'1 = b\n2 = ging | ist gegangen'}
          value={key}
          onChangeText={setKey}
          testID={`${testBase}-key`}
        />
        <HelperText type={parsed.bad.length || error ? 'error' : 'info'}>
          {error ?? (parsed.bad.length ? t('textbooks.key_bad_lines', { lines: parsed.bad.join(', ') }) : t('textbooks.key_hint'))}
        </HelperText>
        <Row>
          {x ? (
            <Button
              icon="delete-outline"
              onPress={async () => {
                await removeExercise(x.id);
                onSaved();
              }}
            >
              {t('common.delete')}
            </Button>
          ) : null}
          {x ? <Button onPress={() => setEditing(false)}>{t('common.cancel')}</Button> : null}
          <Button
            mode="contained"
            testID={`${testBase}-save`}
            disabled={!number.trim() || parsed.bad.length > 0}
            onPress={async () => {
              setError(null);
              try {
                const opts = options
                  .split(/[,;|]/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                await saveExercise(
                  lessonId,
                  { number: number.trim(), page: page ? Number(page) : null, kind, options: kind === 'gap' ? [] : opts },
                  parsed.items,
                  x?.id,
                );
                onSaved();
              } catch (e) {
                setError(errorText(t, e));
              }
            }}
          >
            {t('common.save')}
          </Button>
        </Row>
      </Card.Content>
    </Card>
  );
}

function NewLesson({ bookId, next, onSaved }: { bookId: string; next: number; onSaved: () => void }) {
  const { t } = useTranslation();
  const [no, setNo] = useState(String(next));
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <SectionTitle>{t('textbooks.new_lesson')}</SectionTitle>
      <Row>
        <TextInput
          dense
          mode="outlined"
          style={{ width: 80 }}
          keyboardType="number-pad"
          value={no}
          onChangeText={(v) => setNo(v.replace(/\D/g, ''))}
          testID="lesson-new-no"
        />
        <TextInput
          dense
          mode="outlined"
          style={{ flex: 1 }}
          label={t('textbooks.lesson_title')}
          value={title}
          onChangeText={setTitle}
          testID="lesson-new-title"
        />
        <IconButton
          icon="plus"
          testID="lesson-new-save"
          disabled={!no}
          onPress={async () => {
            setError(null);
            try {
              await saveLesson(bookId, Number(no), title.trim() || null);
              onSaved();
            } catch (e) {
              setError(errorText(t, e));
            }
          }}
        />
      </Row>
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </>
  );
}
