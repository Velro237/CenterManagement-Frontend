import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Checkbox, IconButton, RadioButton, SegmentedButtons, TextInput } from 'react-native-paper';

import { blankQuestion, type EditableQuestion, type QuestionType } from '@/api/assignments';

const TYPES: QuestionType[] = ['mcq', 'multi', 'gap', 'text'];

/** Teacher writes questions with the correct answers inline (SC / MC / gap / open text). */
export function QuestionEditor({ value, onChange }: { value: EditableQuestion[]; onChange: (qs: EditableQuestion[]) => void }) {
  const { t } = useTranslation();
  const set = (i: number, patch: Partial<EditableQuestion>) => onChange(value.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const nextId = () => `q${Math.max(0, ...value.map((q) => Number(q.id.replace(/\D/g, '')) || 0)) + 1}`;
  return (
    <View style={styles.wrap} testID="question-editor">
      {value.map((q, i) => (
        <Card key={q.id} mode="outlined" testID={`qe-${i}`}>
          <Card.Title
            title={t('assignments.question_n', { n: i + 1 })}
            right={() => (
              <IconButton icon="delete-outline" accessibilityLabel={t('common.delete')} onPress={() => onChange(value.filter((_, k) => k !== i))} testID={`qe-${i}-delete`} />
            )}
          />
          <Card.Content style={styles.wrap}>
            <SegmentedButtons
              value={q.type}
              onValueChange={(v) => {
                const type = v as QuestionType;
                set(i, {
                  type,
                  correct: [],
                  options: type === 'mcq' || type === 'multi' ? (q.options.length >= 2 ? q.options : ['', '']) : [],
                });
              }}
              buttons={TYPES.map((x) => ({
                value: x,
                label: t(`assignments.qtype.${x}`),
                testID: `qe-${i}-type-${x}`,
              }))}
            />
            <TextInput
              mode="outlined"
              dense
              multiline
              label={q.type === 'gap' ? t('assignments.prompt_gap') : t('assignments.prompt')}
              value={q.prompt}
              onChangeText={(v) => set(i, { prompt: v })}
              testID={`qe-${i}-prompt`}
            />
            {q.type === 'mcq' || q.type === 'multi'
              ? q.options.map((o, j) => (
                  <View key={j} style={styles.row}>
                    {q.type === 'mcq' ? (
                      <RadioButton
                        value={String(j)}
                        status={q.correct[0] === j ? 'checked' : 'unchecked'}
                        onPress={() => set(i, { correct: [j] })}
                        testID={`qe-${i}-correct-${j}`}
                      />
                    ) : (
                      <Checkbox
                        status={q.correct.includes(j) ? 'checked' : 'unchecked'}
                        onPress={() =>
                          set(i, {
                            correct: q.correct.includes(j) ? q.correct.filter((x) => x !== j) : [...q.correct, j],
                          })
                        }
                        testID={`qe-${i}-correct-${j}`}
                      />
                    )}
                    <TextInput
                      style={styles.flex}
                      mode="outlined"
                      dense
                      label={t('assignments.option_n', { n: j + 1 })}
                      value={o}
                      onChangeText={(v) =>
                        set(i, {
                          options: q.options.map((x, k) => (k === j ? v : x)),
                        })
                      }
                      testID={`qe-${i}-opt-${j}`}
                    />
                    {q.options.length > 2 ? (
                      <IconButton
                        icon="close"
                        accessibilityLabel={t('common.delete')}
                        onPress={() =>
                          set(i, {
                            options: q.options.filter((_, k) => k !== j),
                            correct: q.correct.filter((x) => x !== j).map((x) => (x > j ? x - 1 : x)),
                          })
                        }
                      />
                    ) : null}
                  </View>
                ))
              : null}
            {(q.type === 'mcq' || q.type === 'multi') && q.options.length < 6 ? (
              <Button icon="plus" mode="text" compact onPress={() => set(i, { options: [...q.options, ''] })} testID={`qe-${i}-add-opt`} style={styles.start}>
                {t('assignments.add_option')}
              </Button>
            ) : null}
            {q.type === 'gap' ? (
              <TextInput
                mode="outlined"
                dense
                label={t('assignments.accepted')}
                value={q.accepted}
                onChangeText={(v) => set(i, { accepted: v })}
                testID={`qe-${i}-accepted`}
                autoCapitalize="none"
              />
            ) : null}
          </Card.Content>
        </Card>
      ))}
      <Button icon="plus" mode="outlined" onPress={() => onChange([...value, blankQuestion(Number(nextId().slice(1)))])} testID="qe-add" style={styles.start}>
        {t('assignments.add_question')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flex: { flex: 1 },
  start: { alignSelf: 'flex-start' },
});
