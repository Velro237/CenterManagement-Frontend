import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Checkbox, HelperText, RadioButton, Text, TextInput } from 'react-native-paper';

import { ruleText, type Answers, type ContentItem, type ExerciseResult } from '@/api/learning';
import { StatusChip } from '@/components/ui';
import { speak, stopSpeaking } from '@/lib/speech';
import { errorText } from '@/lib/errors';

function unanswered(v: Answers[string] | undefined): boolean {
  return v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
}

/**
 * Plays an exercise. Homework mode (assignments): retry only while attempts remain (canRetry),
 * expected answers only when the result contains them (after the deadline).
 */
export function ExercisePlayer({
  item,
  onSubmit,
  canRetry = true,
  submitLabel,
}: {
  item: Pick<ContentItem, 'skill' | 'body' | 'language'>;
  onSubmit: (answers: Answers) => Promise<ExerciseResult>;
  canRetry?: boolean | ((r: ExerciseResult) => boolean);
  submitLabel?: string;
}) {
  const { t, i18n } = useTranslation();
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plays, setPlays] = useState(0);
  const questions = item.body.questions ?? [];
  const byId = new Map((result?.details ?? []).map((d) => [d.id, d]));
  const rule = ruleText(item.body.rule, i18n.language);
  // Gesamttest: score per part of the level (grammar / vocabulary)
  const areas = (['grammar', 'vocab'] as const)
    .map((area) => {
      const qs = questions.filter((q) => q.area === area);
      return { area, total: qs.length, right: qs.filter((q) => byId.get(q.id)?.correct === true).length };
    })
    .filter((a) => a.total > 0);

  const submit = async () => {
    if (questions.some((q) => unanswered(answers[q.id]))) {
      setError(t('learn.answer_all'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      stopSpeaking();
      setResult(await onSubmit(answers));
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {item.skill === 'horen' && item.body.script ? (
        <Card mode="contained">
          <Card.Content>
            <Text>{t('learn.horen_hint')}</Text>
          </Card.Content>
          <Card.Actions>
            <Button
              icon="play-circle"
              mode="contained"
              testID="horen-play"
              onPress={() => {
                speak(item.body.script!, item.language, 0.85);
                setPlays((n) => n + 1);
              }}
            >
              {plays === 0 ? t('learn.play') : t('learn.play_again')}
            </Button>
          </Card.Actions>
        </Card>
      ) : null}
      {rule ? (
        <Card mode="contained" testID="exercise-rule">
          <Card.Title title={t('exercises.rule')} left={(p) => <Avatar.Icon {...p} icon="lightbulb-on-outline" size={36} />} />
          <Card.Content>
            <Text style={styles.reading}>{rule}</Text>
          </Card.Content>
        </Card>
      ) : null}
      {item.body.text ? (
        <Card mode="outlined" testID="lesen-text">
          <Card.Content>
            <Text style={styles.reading}>{item.body.text}</Text>
          </Card.Content>
        </Card>
      ) : null}
      {questions.map((q, i) => {
        const d = byId.get(q.id);
        return (
          <Card key={q.id} mode="outlined" testID={`question-${q.id}`} style={d && d.correct !== null ? { borderColor: d.correct ? '#0F9D58' : '#C62828' } : undefined}>
            <Card.Title title={`${i + 1}. ${q.prompt}`} titleNumberOfLines={3} right={() => (d ? d.correct === null ? <StatusChip label={t('learn.teacher_grades')} color="#1565C0" /> : <StatusChip label={d.correct ? t('learn.correct') : t('learn.wrong')} color={d.correct ? '#0F9D58' : '#C62828'} /> : null)} />
            <Card.Content>
              {q.type === 'mcq' ? (
                <RadioButton.Group value={answers[q.id] === undefined ? '' : String(answers[q.id])} onValueChange={(v) => !result && setAnswers((a) => ({ ...a, [q.id]: Number(v) }))}>
                  {(q.options ?? []).map((o, j) => (
                    <RadioButton.Item
                      key={j}
                      label={o}
                      value={String(j)}
                      testID={`opt-${q.id}-${j}`}
                      disabled={!!result}
                      labelStyle={d && d.expected !== undefined && Number(d.expected) === j ? { color: '#0F9D58', fontWeight: '700' } : undefined}
                    />
                  ))}
                </RadioButton.Group>
              ) : q.type === 'multi' ? (
                <View>
                  <Text variant="bodySmall">{t('learn.several_correct')}</Text>
                  {(q.options ?? []).map((o, j) => {
                    const chosen = Array.isArray(answers[q.id]) ? (answers[q.id] as number[]) : [];
                    const expected = Array.isArray(d?.expected) ? (d!.expected as number[]) : [];
                    return (
                      <Checkbox.Item
                        key={j}
                        label={o}
                        testID={`opt-${q.id}-${j}`}
                        status={chosen.includes(j) ? 'checked' : 'unchecked'}
                        disabled={!!result}
                        labelStyle={expected.includes(j) ? { color: '#0F9D58', fontWeight: '700' } : undefined}
                        onPress={() => setAnswers((a) => ({ ...a, [q.id]: chosen.includes(j) ? chosen.filter((x) => x !== j) : [...chosen, j].sort((x, y) => x - y) }))}
                      />
                    );
                  })}
                </View>
              ) : (
                <TextInput
                  mode="outlined"
                  dense={q.type === 'gap'}
                  multiline={q.type === 'text'}
                  numberOfLines={q.type === 'text' ? 4 : 1}
                  value={String(answers[q.id] ?? '')}
                  onChangeText={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
                  editable={!result}
                  testID={q.type === 'text' ? `open-${q.id}` : `gap-${q.id}`}
                  autoCapitalize={q.type === 'text' ? 'sentences' : 'none'}
                />
              )}
              {d && d.correct === false && q.type === 'gap' && d.expected !== undefined ? (
                <Text style={{ color: '#0F9D58' }}>{t('learn.expected', { value: Array.isArray(d.expected) ? (d.expected as string[])[0] : String(d.expected) })}</Text>
              ) : null}
              {d?.explanation ? <Text variant="bodySmall">{d.explanation}</Text> : null}
            </Card.Content>
          </Card>
        );
      })}
      {error ? <HelperText type="error" testID="exercise-error">{error}</HelperText> : null}
      {result ? (
        <Card mode="contained" testID="exercise-result">
          <Card.Title title={t('learn.score', { score: result.score, max: result.max_score })} subtitle={`${result.pct} %`} />
          {areas.length > 1 ? (
            <Card.Content testID="exercise-areas">
              {areas.map((a) => (
                <Text key={a.area}>{t('exercises.area_score', { area: t(`exercises.area.${a.area}`), right: a.right, total: a.total })}</Text>
              ))}
            </Card.Content>
          ) : null}
          {result.script ? (
            <Card.Content>
              <Text variant="labelMedium">{t('learn.transcript')}</Text>
              <Text>{result.script}</Text>
            </Card.Content>
          ) : null}
          {(typeof canRetry === 'function' ? canRetry(result) : canRetry) ? (
            <Card.Actions>
              <Button
                onPress={() => {
                setResult(null);
                setAnswers({});
              }}
              testID="exercise-retry"
            >
                {t('common.retry')}
              </Button>
            </Card.Actions>
          ) : null}
        </Card>
      ) : (
        <View>
          <Button mode="contained" icon="check" onPress={submit} loading={busy} disabled={busy} testID="exercise-submit">
            {submitLabel ?? t('learn.check')}
          </Button>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({ reading: { fontSize: 17, lineHeight: 26 } });
