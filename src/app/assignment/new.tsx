import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Checkbox, HelperText, List, SegmentedButtons, Switch, Text, TextInput } from 'react-native-paper';

import {
  assignableExercises,
  blankQuestion,
  draftAssignment,
  dueIso,
  type EditableQuestion,
  type ExerciseDraft,
  fromDraft,
  questionProblems,
  type QuestionType,
  saveAssignmentExercise,
  toBodyAndKey,
  type WritingDraft,
} from '@/api/assignments';
import { bookAssignmentTitle, bundleBookExercises } from '@/api/books';
import { createAssignment } from '@/api/teacher';
import { useFeature, useModule } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { BookExercisePicker, type BookSelection } from '@/features/books/BookExercisePicker';
import { QuestionEditor } from '@/features/teacher/QuestionEditor';
import { isoDateFromToday } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';
import { DateInput } from '@/components/DateInput';

type Mode = 'task' | 'exercise';
type Source = 'own' | 'catalogue' | 'book';
const AI_TYPES: QuestionType[] = ['mcq', 'multi', 'gap', 'text'];

export default function NewAssignmentScreen() {
  const { t, i18n } = useTranslation();
  const {
    classId,
    contentItemId,
    title: presetTitle,
    instructions: presetInstr,
  } = useLocalSearchParams<{
    classId: string;
    contentItemId?: string;
    title?: string;
    instructions?: string;
  }>();
  const aiInPlan = useFeature('ai_teacher');
  const teacherTools = useModule('teacher_tools');
  const hasAi = aiInPlan && teacherTools;
  const hasBooks = useFeature('books');
  const [mode, setMode] = useState<Mode>(contentItemId ? 'exercise' : 'task');
  const [source, setSource] = useState<Source>(contentItemId ? 'catalogue' : 'own');
  const [f, setF] = useState({
    title: presetTitle ?? '',
    instructions: presetInstr ?? '',
    type: 'text',
    max_score: '20',
    due: isoDateFromToday(7),
    time: '23:59',
    block: false,
    attempts: '1',
  });
  const [questions, setQuestions] = useState<EditableQuestion[]>([blankQuestion(1)]);
  const [itemId, setItemId] = useState<string | null>(contentItemId ?? null);
  const [bookSel, setBookSel] = useState<BookSelection | null>(null);
  const [autoTitle, setAutoTitle] = useState<string | null>(null);
  const catalogue = useAsync(() => assignableExercises(classId), [classId], !!classId && mode === 'exercise' && source === 'catalogue');
  const [ai, setAi] = useState({
    open: false,
    topic: '',
    text: '',
    count: '5',
    types: ['mcq', 'gap'] as QuestionType[],
    busy: false,
    error: null as string | null,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const due = dueIso(f.due, f.time);
  // a new assignment with a deadline already passed would be overdue for the whole class at once
  const duePast = !!due && new Date(due).getTime() <= Date.now();
  const problems = mode === 'exercise' && source === 'own' ? questionProblems(questions) : [];
  const valid = f.title.trim().length > 1 && Number(f.max_score) > 0 && !!due && !duePast && (mode === 'task' || (source === 'own' ? questions.length > 0 && problems.length === 0 : source === 'book' ? !!bookSel : !!itemId));

  const runAi = async () => {
    setAi((a) => ({ ...a, busy: true, error: null }));
    try {
      const r = await draftAssignment({
        class_id: classId,
        mode: mode === 'exercise' ? 'exercise' : 'writing',
        topic: ai.topic.trim() || undefined,
        source_text: ai.text.trim() || undefined,
        count: Number(ai.count) || 5,
        types: ai.types,
        lang: i18n.language.slice(0, 2),
      });
      if (r.mode === 'exercise') {
        const d = r.draft as ExerciseDraft;
        setQuestions(fromDraft(d));
        setF((x) => ({
          ...x,
          title: x.title || d.title,
          instructions: x.instructions || d.instructions,
        }));
      } else {
        const d = r.draft as WritingDraft;
        setF((x) => ({ ...x, title: d.title, instructions: d.instructions }));
      }
      setAi((a) => ({ ...a, busy: false, open: false }));
    } catch (e) {
      setAi((a) => ({ ...a, busy: false, error: errorText(t, e) }));
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      let content = itemId;
      if (mode === 'exercise' && source === 'book' && bookSel) {
        content = await bundleBookExercises(classId, bookSel.ids, f.title.trim());
      }
      if (mode === 'exercise' && source === 'own') {
        const { body, answers } = toBodyAndKey(questions);
        content = await saveAssignmentExercise(classId, f.title.trim(), body, answers);
      }
      const r = await createAssignment({
        class_id: classId,
        title: f.title.trim(),
        instructions: f.instructions.trim(),
        type: mode === 'exercise' ? 'exercise' : f.type,
        max_score: Number(f.max_score),
        due_at: due,
        content_item_id: mode === 'exercise' ? content : (contentItemId ?? null),
        late_policy: f.block ? 'block' : 'allow',
        attempts_allowed: mode === 'exercise' ? Math.min(10, Math.max(1, Number(f.attempts) || 1)) : 1,
      });
      router.replace(`/assignment/${r.id}`);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="assignment-new-screen">
      <Stack.Screen options={{ headerShown: true, title: t('assignments.new') }} />
      <SegmentedButtons
        value={mode}
        onValueChange={(v) => setMode(v as Mode)}
        buttons={[
          {
            value: 'task',
            label: t('assignments.mode_task'),
            icon: 'pencil',
            testID: 'mode-task',
          },
          {
            value: 'exercise',
            label: t('assignments.mode_exercise'),
            icon: 'check-decagram',
            testID: 'mode-exercise',
          },
        ]}
      />
      <Text variant="bodySmall">{mode === 'exercise' ? t('assignments.mode_exercise_hint') : t('assignments.mode_task_hint')}</Text>

      {hasAi && (mode === 'task' || source === 'own') ? (
        <Card mode="outlined">
          <List.Accordion
            title={t('assignments.ai_title')}
            description={mode === 'exercise' ? t('assignments.ai_hint_exercise') : t('assignments.ai_hint_writing')}
            left={(p) => <List.Icon {...p} icon="robot-outline" />}
            expanded={ai.open}
            onPress={() => setAi((a) => ({ ...a, open: !a.open }))}
            testID="ai-toggle"
          >
            <View style={styles.pad}>
              <TextInput mode="outlined" dense label={t('assignments.ai_topic')} value={ai.topic} onChangeText={(v) => setAi((a) => ({ ...a, topic: v }))} testID="ai-topic" />
              <TextInput
                mode="outlined"
                multiline
                numberOfLines={4}
                label={t('assignments.ai_source')}
                value={ai.text}
                onChangeText={(v) => setAi((a) => ({ ...a, text: v }))}
                testID="ai-source"
              />
              {mode === 'exercise' ? (
                <>
                  <TextInput
                    mode="outlined"
                    dense
                    keyboardType="number-pad"
                    label={t('assignments.ai_count')}
                    value={ai.count}
                    onChangeText={(v) =>
                      setAi((a) => ({
                        ...a,
                        count: v.replace(/\D/g, '').slice(0, 2),
                      }))
                    }
                  />
                  <Row>
                    {AI_TYPES.map((x) => (
                      <Checkbox.Item
                        key={x}
                        label={t(`assignments.qtype.${x}`)}
                        status={ai.types.includes(x) ? 'checked' : 'unchecked'}
                        onPress={() =>
                          setAi((a) => ({
                            ...a,
                            types: a.types.includes(x) ? a.types.filter((y) => y !== x) : [...a.types, x],
                          }))
                        }
                        testID={`ai-type-${x}`}
                      />
                    ))}
                  </Row>
                </>
              ) : null}
              {ai.error ? <HelperText type="error">{ai.error}</HelperText> : null}
              <Button
                mode="contained-tonal"
                icon="auto-fix"
                loading={ai.busy}
                disabled={ai.busy || (!ai.topic.trim() && !ai.text.trim()) || (mode === 'exercise' && ai.types.length === 0)}
                onPress={runAi}
                testID="ai-generate"
              >
                {t('assignments.ai_generate')}
              </Button>
              <Text variant="bodySmall">{t('assignments.ai_review')}</Text>
            </View>
          </List.Accordion>
        </Card>
      ) : null}

      <TextInput testID="assignment-title" mode="outlined" label={t('assignments.title_label')} value={f.title} onChangeText={(v) => setF((x) => ({ ...x, title: v }))} />
      <TextInput
        testID="assignment-instructions"
        mode="outlined"
        multiline
        numberOfLines={4}
        label={t('assignments.instructions')}
        value={f.instructions}
        onChangeText={(v) => setF((x) => ({ ...x, instructions: v }))}
      />

      {mode === 'task' ? (
        <SegmentedButtons
          value={f.type}
          onValueChange={(v) => setF((x) => ({ ...x, type: v }))}
          buttons={[
            { value: 'text', label: t('assignments.type_text') },
            ...(hasAi
              ? [
                  {
                    value: 'writing_ai',
                    label: 'IA',
                    testID: 'type-writing_ai',
                  },
                ]
              : []),
            {
              value: 'photo',
              label: t('assignments.type_photo').split(' ')[0],
            },
            {
              value: 'audio',
              label: t('assignments.type_audio').split(' ')[0],
              testID: 'type-audio',
            },
          ]}
        />
      ) : (
        <>
          <SegmentedButtons
            value={source}
            onValueChange={(v) => setSource(v as Source)}
            buttons={[
              {
                value: 'own',
                label: t('assignments.source_own'),
                testID: 'source-own',
              },
              ...(hasBooks
                ? [
                    {
                      value: 'book',
                      label: t('assignments.source_book'),
                      testID: 'source-book',
                    },
                  ]
                : []),
              {
                value: 'catalogue',
                label: t('assignments.source_catalogue'),
                testID: 'source-catalogue',
              },
            ]}
          />
          {source === 'own' ? (
            <>
              <QuestionEditor value={questions} onChange={setQuestions} />
              {problems.length ? (
                <HelperText type="info" testID="question-problems">
                  {problems
                    .slice(0, 3)
                    .map((p) => `${p.id.replace('q', '#')}: ${t(`assignments.q_error.${p.problem}`)}`)
                    .join(' · ')}
                </HelperText>
              ) : null}
            </>
          ) : source === 'book' ? (
            <BookExercisePicker
              classId={classId}
              onChange={(sel) => {
                setBookSel(sel);
                // default title "Book p. 10 ex. 1, 2" unless the teacher typed one
                const next = sel ? bookAssignmentTitle(sel.bookTitle, sel.page, sel.nos, t) : null;
                setF((x) => (x.title === '' || x.title === autoTitle ? { ...x, title: next ?? '' } : x));
                setAutoTitle(next);
              }}
            />
          ) : (
            <AsyncView state={catalogue}>
              {(rows) =>
                rows.length === 0 ? (
                  <Text>{t('assignments.catalogue_empty')}</Text>
                ) : (
                  <>
                    {rows.map((x) => (
                      <List.Item
                        key={x.id}
                        testID={`pick-${x.id}`}
                        title={x.title}
                        description={`${t(`learn.group.${x.skill}`, { defaultValue: x.skill })} · ${t('assignments.questions', { count: x.questions })}${x.book_ref ? ` · ${x.book_ref}` : ''}`}
                        left={(p) => <List.Icon {...p} icon={itemId === x.id ? 'radiobox-marked' : 'radiobox-blank'} />}
                        right={() => (
                          <StatusChip
                            label={x.scope === 'centre' ? t('assignments.own_centre') : x.is_free_sample ? t('assignments.free') : t('assignments.needs_pass')}
                            color={x.scope === 'centre' || x.is_free_sample ? '#0F9D58' : '#B45309'}
                          />
                        )}
                        onPress={() => {
                          setItemId(x.id);
                          setF((v) => ({ ...v, title: v.title || x.title }));
                        }}
                      />
                    ))}
                  </>
                )
              }
            </AsyncView>
          )}
        </>
      )}

      <SectionTitle>{t('assignments.deadline')}</SectionTitle>
      <Row>
        <DateInput style={styles.flex} mode="outlined" label={t('assignments.due')} value={f.due} onChangeText={(v) => setF((x) => ({ ...x, due: v }))} testID="assignment-due" />
        <TextInput
          style={styles.time}
          mode="outlined"
          label={t('assignments.time')}
          value={f.time}
          onChangeText={(v) => setF((x) => ({ ...x, time: v }))}
          testID="assignment-time"
        />
      </Row>
      {duePast ? (
        <HelperText type="error" testID="assignment-due-past">
          {t('assignments.due_past')}
        </HelperText>
      ) : !due ? (
        <HelperText type="error">{t('errors.date')}</HelperText>
      ) : null}
      <View style={styles.switchRow}>
        <Text style={styles.flex}>{t('assignments.block_late')}</Text>
        <Switch value={f.block} onValueChange={(v) => setF((x) => ({ ...x, block: v }))} testID="assignment-block" />
      </View>
      <Row>
        <TextInput
          style={styles.flex}
          mode="outlined"
          label={t('assignments.max_score')}
          keyboardType="number-pad"
          value={f.max_score}
          onChangeText={(v) => setF((x) => ({ ...x, max_score: v.replace(/\D/g, '') }))}
        />
        {mode === 'exercise' ? (
          <TextInput
            style={styles.flex}
            mode="outlined"
            label={t('assignments.attempts')}
            keyboardType="number-pad"
            value={f.attempts}
            onChangeText={(v) =>
              setF((x) => ({
                ...x,
                attempts: v.replace(/\D/g, '').slice(0, 2),
              }))
            }
            testID="assignment-attempts"
          />
        ) : null}
      </Row>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button testID="assignment-save" mode="contained" disabled={!valid || busy} loading={busy} onPress={save}>
        {t('common.save')}
      </Button>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 12, gap: 8 },
  flex: { flex: 1 },
  time: { width: 110 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
