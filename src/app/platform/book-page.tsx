import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';

import { type AnswerKey, draftAssignment, type EditableQuestion, type ExerciseDraft, fromDraft, keyCompleteness, questionProblems, toBodyAndKey } from '@/api/assignments';
import { adminBookPage, adminDeleteBookItem, adminSaveBookExercise, adminSaveBookPage, blocksToText, type BookPage, type PageExercise, pagePlainText, textToBlocks } from '@/api/books';
import { AsyncView, Row, Screen, SectionTitle } from '@/components/ui';
import { BlockView, MediaButtons } from '@/features/books/BookPageView';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';
import { QuestionEditor } from '@/features/teacher/QuestionEditor';
import { useAsync } from '@/lib/useAsync';

const SKILLS = ['lesen', 'horen', 'schreiben', 'sprechen', 'grammar', 'vocab', 'mixed'] as const;

interface Draft {
  key: string;
  id?: string;
  exercise_no: string;
  title: string;
  skill: string;
  text: string;
  questions: EditableQuestion[];
}

function toDraft(e: PageExercise): Draft {
  return {
    key: e.id,
    id: e.id,
    exercise_no: e.exercise_no ?? '',
    title: e.title,
    skill: e.skill,
    text: e.body.text ?? '',
    questions: fromDraft({ title: e.title, instructions: '', questions: e.body.questions ?? [], answers: e.answers ?? {} }),
  };
}

function ExerciseCard({ bookId, page, d, pageText, onSaved, onRemove }: { bookId: string; page: number; d: Draft; pageText: string; onSaved: () => void; onRemove: () => void }) {
  const { t, i18n } = useTranslation();
  const [x, setX] = useState(d);
  const [msg, setMsg] = useState<string | null>(null);
  const a = useAction();
  const keyState = keyCompleteness(x.questions);
  const structural = questionProblems(x.questions).filter((p) => p.problem === 'prompt' || p.problem === 'options');
  const save = () =>
    a.run(async () => {
      const { body, answers } = toBodyAndKey(x.questions, x.text);
      const id = await adminSaveBookExercise(bookId, page, { id: x.id, exercise_no: x.exercise_no || null, title: x.title, skill: x.skill, body }, keyState === 'complete' ? answers : null);
      setX((v) => ({ ...v, id }));
      setMsg(keyState === 'complete' ? t('common.saved') : t('books.saved_without_key'));
      onSaved();
    });
  const aiKey = () =>
    a.run(async () => {
      const { body } = toBodyAndKey(x.questions, x.text);
      const r = await draftAssignment({ book_id: bookId, mode: 'answers', questions: body.questions, source_text: [pageText, x.text].filter(Boolean).join('\n\n') || undefined, lang: i18n.language.slice(0, 2) });
      const answers = (r.draft as { answers: AnswerKey }).answers;
      const solved = fromDraft({ title: '', instructions: '', questions: body.questions, answers });
      setX((v) => ({ ...v, questions: v.questions.map((q, i) => ({ ...q, correct: solved[i].correct, accepted: solved[i].accepted || q.accepted })) }));
      setMsg(t('books.ai_key_done'));
    });
  return (
    <Card mode="outlined" testID={`admin-ex-${x.exercise_no || x.key}`}>
      <Card.Content style={styles.gap}>
        <Row>
          <TextInput style={styles.small} mode="outlined" dense label={t('books.ex_no')} value={x.exercise_no} onChangeText={(v) => setX((s) => ({ ...s, exercise_no: v }))} testID="ex-no" />
          <TextInput style={styles.flex} mode="outlined" dense label={t('assignments.title_label')} value={x.title} onChangeText={(v) => setX((s) => ({ ...s, title: v }))} testID="ex-title" />
          <Picker label={t('books.skill')} value={x.skill} onChange={(v) => setX((s) => ({ ...s, skill: v }))} options={SKILLS.map((k) => ({ value: k, label: t(`learn.group.${k}`, { defaultValue: k }) }))} />
        </Row>
        <TextInput mode="outlined" dense multiline label={t('books.ex_text')} value={x.text} onChangeText={(v) => setX((s) => ({ ...s, text: v }))} />
        <QuestionEditor value={x.questions} onChange={(qs) => setX((s) => ({ ...s, questions: qs }))} />
        <Text variant="bodySmall" testID="ex-key-state" style={{ color: keyState === 'complete' ? '#0F9D58' : '#B45309' }}>
          {t(`books.key_${keyState}`)}
        </Text>
        {msg ? <HelperText type="info" testID="ex-msg">{msg}</HelperText> : null}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Row>
          <Button mode="contained" icon="content-save" loading={a.busy} disabled={a.busy || structural.length > 0 || x.questions.length === 0 || keyState === 'partial'} onPress={() => void save()} testID="ex-save">
            {t('common.save')}
          </Button>
          <Button mode="outlined" icon="robot-outline" disabled={a.busy || x.questions.length === 0 || structural.length > 0} onPress={() => void aiKey()} testID="ex-ai-key">
            {t('books.ai_key')}
          </Button>
          <Button
            mode="text"
            icon="delete-outline"
            textColor="#C62828"
            onPress={() => (x.id ? void a.run(() => adminDeleteBookItem('exercise', x.id!)).then(onRemove) : onRemove())}
          >
            {t('common.delete')}
          </Button>
        </Row>
      </Card.Content>
    </Card>
  );
}

function PageEditor({ p, onSaved }: { p: BookPage; onSaved: () => void }) {
  const { t, i18n } = useTranslation();
  const [f, setF] = useState({ label: p.label ?? '', title: p.title ?? '', text: blocksToText(p.body.blocks) });
  const [drafts, setDrafts] = useState<Draft[]>(p.exercises.map(toDraft));
  const [msg, setMsg] = useState<string | null>(null);
  const a = useAction();
  const blocks = textToBlocks(f.text);
  const pageText = pagePlainText(blocks);
  const add = (d?: Partial<Draft>) =>
    setDrafts((xs) => [...xs, { key: `new-${Date.now()}-${xs.length}`, exercise_no: String(xs.length + 1), title: '', skill: 'mixed', text: '', questions: [], ...d }]);
  return (
    <>
      <Card mode="outlined">
        <Card.Title title={`${t('books.page_short')} ${p.page_no}`} subtitle={p.exists ? undefined : t('books.new_page')} />
        <Card.Content style={styles.gap}>
          <Row>
            <TextInput style={styles.flex} mode="outlined" dense label={t('books.label')} value={f.label} onChangeText={(v) => setF((x) => ({ ...x, label: v }))} testID="page-label" />
            <TextInput style={styles.flex} mode="outlined" dense label={t('assignments.title_label')} value={f.title} onChangeText={(v) => setF((x) => ({ ...x, title: v }))} testID="page-title" />
          </Row>
          <TextInput mode="outlined" multiline numberOfLines={8} label={t('books.page_text')} value={f.text} onChangeText={(v) => setF((x) => ({ ...x, text: v }))} testID="page-text" />
          <Text variant="bodySmall">{t('books.page_text_hint')}</Text>
          {blocks.slice(0, 3).map((b, i) => (
            <BlockView key={i} b={b} />
          ))}
          <MediaButtons media={p.media} />
          {msg ? <HelperText type="info" testID="page-msg">{msg}</HelperText> : null}
          {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
          <Row>
            <Button
              mode="contained"
              icon="content-save"
              loading={a.busy}
              testID="page-save"
              onPress={() =>
                void a.run(() => adminSaveBookPage(p.book_id, p.page_no, { label: f.label || null, title: f.title || null, body: { blocks } })).then((id) => {
                  if (id) {
                    setMsg(t('common.saved'));
                    onSaved();
                  }
                })
              }
            >
              {t('books.save_page')}
            </Button>
            <Button
              mode="outlined"
              icon="robot-outline"
              disabled={!pageText.trim() || a.busy}
              testID="page-ai-exercises"
              onPress={() =>
                void a.run(async () => {
                  const r = await draftAssignment({ book_id: p.book_id, mode: 'exercise', source_text: pageText, count: 5, types: ['mcq', 'gap', 'multi'], lang: i18n.language.slice(0, 2) });
                  const d = r.draft as ExerciseDraft;
                  add({ title: d.title, questions: fromDraft(d) });
                  setMsg(t('books.ai_exercise_done'));
                })
              }
            >
              {t('books.ai_exercises')}
            </Button>
          </Row>
        </Card.Content>
      </Card>
      <SectionTitle>{t('books.exercises')}</SectionTitle>
      {drafts.map((d) => (
        <ExerciseCard key={d.key} bookId={p.book_id} page={p.page_no} d={d} pageText={pageText} onSaved={onSaved} onRemove={() => setDrafts((xs) => xs.filter((x) => x.key !== d.key))} />
      ))}
      <Button mode="outlined" icon="plus" onPress={() => add()} testID="ex-add" style={styles.start}>
        {t('books.add_exercise')}
      </Button>
    </>
  );
}

/** Platform: edit one book page (content, exercises with answer key, AI help). */
export default function BookPageEditorScreen() {
  const { t } = useTranslation();
  const { book, page } = useLocalSearchParams<{ book: string; page: string }>();
  const pg = useAsync(() => adminBookPage(book, Number(page)), [book, page], !!book && !!page);
  return (
    <Screen testID="book-page-editor">
      <Stack.Screen options={{ headerShown: true, title: `${t('books.page_short')} ${page}` }} />
      <AsyncView state={pg}>{(p) => <PageEditor key={`${p.book_id}-${p.page_no}`} p={p} onSaved={() => undefined} />}</AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({ gap: { gap: 8 }, flex: { flex: 1 }, small: { width: 90 }, start: { alignSelf: 'flex-start' } });
