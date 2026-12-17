import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, RadioButton, Text, TextInput } from 'react-native-paper';

import type { ContentItem, ExerciseResult } from '@/api/learning';
import { StatusChip } from '@/components/ui';
import { speakGerman, stopSpeaking } from '@/lib/speech';

export function ExercisePlayer({ item, onSubmit }: { item: ContentItem; onSubmit: (answers: Record<string, number | string>) => Promise<ExerciseResult> }) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plays, setPlays] = useState(0);
  const questions = item.body.questions ?? [];
  const byId = new Map((result?.details ?? []).map((d) => [d.id, d]));

  const submit = async () => {
    if (questions.some((q) => answers[q.id] === undefined || answers[q.id] === '')) {
      setError(t('learn.answer_all'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      stopSpeaking();
      setResult(await onSubmit(answers));
    } catch (e) {
      setError((e as Error).message);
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
                speakGerman(item.body.script!, 0.85);
                setPlays((n) => n + 1);
              }}
            >
              {plays === 0 ? t('learn.play') : t('learn.play_again')}
            </Button>
          </Card.Actions>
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
          <Card key={q.id} mode="outlined" testID={`question-${q.id}`} style={d ? { borderColor: d.correct ? '#0F9D58' : '#C62828' } : undefined}>
            <Card.Title title={`${i + 1}. ${q.prompt}`} titleNumberOfLines={3} right={() => (d ? <StatusChip label={d.correct ? t('learn.correct') : t('learn.wrong')} color={d.correct ? '#0F9D58' : '#C62828'} /> : null)} />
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
                      labelStyle={d && Number(d.expected) === j ? { color: '#0F9D58', fontWeight: '700' } : undefined}
                    />
                  ))}
                </RadioButton.Group>
              ) : (
                <TextInput
                  mode="outlined"
                  dense
                  value={String(answers[q.id] ?? '')}
                  onChangeText={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
                  editable={!result}
                  testID={`gap-${q.id}`}
                  autoCapitalize="none"
                />
              )}
              {d && !d.correct && q.type === 'gap' ? (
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
          {result.script ? (
            <Card.Content>
              <Text variant="labelMedium">{t('learn.transcript')}</Text>
              <Text>{result.script}</Text>
            </Card.Content>
          ) : null}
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
        </Card>
      ) : (
        <View>
          <Button mode="contained" icon="check" onPress={submit} loading={busy} disabled={busy} testID="exercise-submit">
            {t('learn.check')}
          </Button>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({ reading: { fontSize: 17, lineHeight: 26 } });
