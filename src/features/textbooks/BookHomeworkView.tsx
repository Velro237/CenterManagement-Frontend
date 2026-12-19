import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, HelperText, Text, TextInput } from 'react-native-paper';

import { type Answers, type BookHomework, bookHomework, type HomeworkExercise, lessonAudioUrl, openItems, resultOf, submitBookHomework } from '@/api/textbooks';
import { AsyncView, Screen, StatusChip } from '@/components/ui';
import { DeadlineBanner } from '@/features/student/StudentAssignment';
import { formatDateTime } from '@/lib/format';
import { openUrlFrom } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

const GOOD = '#2E7D32';
const BAD = '#C62828';

/** Book homework: students answer (choice, gap, matching) and get the score at once; the key shows after the deadline.
 *  Teachers see the exercises with the key (embedded in the assignment overview). */
export function BookHomeworkView({ id, embedded }: { id: string; embedded?: boolean }) {
  const hw = useAsync(() => bookHomework(id), [id], !!id);
  const body = (
    <AsyncView state={hw}>{(d) => <HomeworkBody key={d.submission?.submitted_at ?? 'new'} hw={d} embedded={embedded} onDone={hw.reload} />}</AsyncView>
  );
  if (embedded) return body;
  return (
    <Screen refreshing={hw.loading} onRefresh={hw.reload} testID="book-homework">
      {body}
    </Screen>
  );
}

function HomeworkBody({ hw, embedded, onDone }: { hw: BookHomework; embedded?: boolean; onDone: () => void }) {
  const { t } = useTranslation();
  const sub = hw.submission;
  const [answers, setAnswers] = useState<Answers>(sub?.answers ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canAnswer = !embedded && !sub;
  const open = openItems(hw, answers);
  const set = (ex: string, n: string, v: string) => setAnswers((a) => ({ ...a, [ex]: { ...(a[ex] ?? {}), [n]: v } }));

  return (
    <>
      <Card mode="outlined">
        <Card.Title
          title={hw.title}
          subtitle={`${hw.book} · ${t('textbooks.lesson_n', { no: hw.lesson_no })}${hw.lesson_title ? ` · ${hw.lesson_title}` : ''}`}
          subtitleNumberOfLines={2}
        />
        <Card.Content style={{ gap: 6 }}>
          {hw.instructions ? <Text>{hw.instructions}</Text> : null}
          {hw.due_at ? <Text variant="bodySmall">{t('textbooks.due', { date: formatDateTime(hw.due_at) })}</Text> : null}
          {hw.audio_path ? (
            <Button
              icon="headphones"
              mode="outlined"
              style={{ alignSelf: 'flex-start' }}
              testID="lesson-audio"
              onPress={() => openUrlFrom(() => lessonAudioUrl(hw.audio_path!))}
            >
              {t('textbooks.listen')}
            </Button>
          ) : null}
        </Card.Content>
      </Card>
      {!embedded ? <DeadlineBanner dueAt={hw.due_at} block={false} handedIn={!!sub} /> : null}
      {sub ? (
        <Card mode="contained" testID="book-score">
          <Card.Title
            title={t('assignments.your_score', { score: sub.score ?? 0, max: hw.max_score })}
            subtitle={hw.revealed ? t('textbooks.key_shown') : t('assignments.key_after_deadline')}
            subtitleNumberOfLines={2}
          />
        </Card>
      ) : null}
      {hw.exercises.map((x) => (
        <ExerciseCard
          key={x.id}
          x={x}
          hw={hw}
          answers={answers[x.id] ?? sub?.answers?.[x.id] ?? {}}
          editable={canAnswer}
          onChange={(n, v) => set(x.id, n, v)}
        />
      ))}
      {canAnswer ? (
        <>
          {error ? <HelperText type="error">{error}</HelperText> : null}
          {open > 0 ? <HelperText type="info">{t('textbooks.open_items', { count: open })}</HelperText> : null}
          <Button
            mode="contained"
            testID="book-submit"
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              setError(null);
              try {
                await submitBookHomework(hw.id, answers);
                onDone();
              } catch (e) {
                setError(errorText(t, e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {t('student.submit')}
          </Button>
        </>
      ) : null}
    </>
  );
}

function ExerciseCard({
  x,
  hw,
  answers,
  editable,
  onChange,
}: {
  x: HomeworkExercise;
  hw: BookHomework;
  answers: Record<string, string>;
  editable: boolean;
  onChange: (n: string, v: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <Card mode="outlined" testID={`book-ex-${x.number}`}>
      <Card.Title
        title={`${t('textbooks.exercise_n', { no: x.number })}${x.page ? ` · ${t('textbooks.page_n', { page: x.page })}` : ''}`}
        subtitle={x.instructions ?? t(`textbooks.kind.${x.kind}`)}
        subtitleNumberOfLines={2}
      />
      <Card.Content style={{ gap: 8 }}>
        {x.items.map((n) => {
          const ok = hw.revealed ? resultOf(hw.submission?.results, x.id, n) : null;
          const key = x.key?.find((k) => k.n === n)?.answer;
          return (
            <View key={n} style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }} testID={`book-item-${x.number}-${n}`}>
              <Text style={{ width: 28, fontWeight: '600' }}>{n}</Text>
              {x.kind === 'gap' ? (
                <TextInput
                  dense
                  mode="outlined"
                  style={{ flex: 1, minWidth: 140 }}
                  value={answers[n] ?? ''}
                  editable={editable}
                  onChangeText={(v) => onChange(n, v)}
                  testID={`book-input-${x.number}-${n}`}
                />
              ) : (
                x.options.map((o) => (
                  <Chip
                    key={o}
                    compact
                    selected={(answers[n] ?? '') === o}
                    disabled={!editable && (answers[n] ?? '') !== o}
                    onPress={editable ? () => onChange(n, o) : undefined}
                    testID={`book-opt-${x.number}-${n}-${o}`}
                  >
                    {o}
                  </Chip>
                ))
              )}
              {ok != null ? <StatusChip label={ok ? '✓' : '✗'} color={ok ? GOOD : BAD} /> : null}
              {key && (ok === false || !hw.submission) ? (
                <Text variant="bodySmall" style={{ color: GOOD }} testID={`book-key-${x.number}-${n}`}>
                  {key.join(' / ')}
                </Text>
              ) : null}
            </View>
          );
        })}
      </Card.Content>
    </Card>
  );
}
