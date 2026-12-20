import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, HelperText, IconButton, RadioButton, TextInput } from 'react-native-paper';

import { LEVELS } from '@/api/exams';
import { LANGUAGE_CODES } from '@/lib/levels';
import { Picker } from '@/features/common/Picker';
import { errorText } from '@/lib/errors';

interface DraftQuestion {
  prompt: string;
  options: string[];
  answer: number;
}

export interface ContentDraft {
  item: Record<string, unknown>;
  answers: Record<string, number> | null;
}

/** Validation + payload for a centre-layer item (lesson text or reading MCQ). Exported for tests. */
export function buildContent(input: {
  centreId: string;
  kind: 'lesson' | 'exercise';
  level: string;
  language?: string;
  title: string;
  bookRef: string;
  text: string;
  questions: DraftQuestion[];
}): ContentDraft | string {
  if (input.title.trim().length < 3) return 'content.errors.title';
  if (!input.text.trim()) return 'content.errors.text';
  const base = { scope: 'centre', centre_id: input.centreId, kind: input.kind, level: input.level, language: input.language ?? 'de', title: input.title.trim(), book_ref: input.bookRef.trim() || null };
  if (input.kind === 'lesson') {
    return { item: { ...base, skill: 'vocab', body: { sections: [{ heading: input.title.trim(), text: input.text.trim() }], vocab: [] } }, answers: null };
  }
  const qs = input.questions.filter((q) => q.prompt.trim());
  if (!qs.length) return 'content.errors.questions';
  if (qs.some((q) => q.options.filter((o) => o.trim()).length < 2 || !q.options[q.answer]?.trim())) return 'content.errors.options';
  const questions = qs.map((q, i) => ({ id: `q${i + 1}`, type: 'mcq', prompt: q.prompt.trim(), options: q.options.map((o) => o.trim()).filter(Boolean) }));
  const answers = Object.fromEntries(qs.map((q, i) => [`q${i + 1}`, q.options.slice(0, q.answer).filter((o) => o.trim()).length]));
  return { item: { ...base, skill: 'lesen', body: { text: input.text.trim(), questions } }, answers };
}

export function ContentEditor({ centreId, onSave }: { centreId: string; onSave: (d: ContentDraft) => Promise<void> }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<'lesson' | 'exercise'>('exercise');
  const [level, setLevel] = useState('A1');
  const [language, setLanguage] = useState('de');
  const [title, setTitle] = useState('');
  const [bookRef, setBookRef] = useState('');
  const [text, setText] = useState('');
  const [questions, setQuestions] = useState<DraftQuestion[]>([{ prompt: '', options: ['', '', ''], answer: 0 }]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const setQ = (i: number, patch: Partial<DraftQuestion>) => setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));

  const save = async () => {
    const r = buildContent({ centreId, kind, level, language, title, bookRef, text, questions });
    if (typeof r === 'string') {
      setError(t(r));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave(r);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Picker label={t('content.kind')} value={kind} onChange={(v) => setKind(v as typeof kind)} options={[{ value: 'exercise', label: t('content.kinds.exercise') }, { value: 'lesson', label: t('content.kinds.lesson') }]} testID="ce-kind" />
      <Picker label={t('classes.language')} value={language} onChange={setLanguage} options={LANGUAGE_CODES.map((l) => ({ value: l, label: t(`languages.${l}`) }))} testID="ce-language" />
      <Picker label={t('common.level')} value={level} onChange={setLevel} options={LEVELS.map((l) => ({ value: l, label: l }))} testID="ce-level" />
      <TextInput mode="outlined" label={t('content.title')} value={title} onChangeText={setTitle} testID="ce-title" />
      <TextInput mode="outlined" label={t('content.book_ref')} placeholder={t('content.book_ref_example')} value={bookRef} onChangeText={setBookRef} testID="ce-bookref" />
      <TextInput mode="outlined" multiline numberOfLines={6} label={kind === 'lesson' ? t('content.lesson_text') : t('content.reading_text')} value={text} onChangeText={setText} testID="ce-text" />
      {kind === 'exercise'
        ? questions.map((q, i) => (
            <Card key={i} mode="outlined">
              <Card.Content>
                <TextInput mode="outlined" dense label={t('content.question', { n: i + 1 })} value={q.prompt} onChangeText={(v) => setQ(i, { prompt: v })} testID={`ce-q${i}`} />
                <RadioButton.Group value={String(q.answer)} onValueChange={(v) => setQ(i, { answer: Number(v) })}>
                  {q.options.map((o, j) => (
                    <View key={j} style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <RadioButton value={String(j)} testID={`ce-q${i}-correct-${j}`} />
                      <TextInput
                        mode="outlined"
                        dense
                        style={{ flex: 1 }}
                        label={t('content.option', { n: j + 1 })}
                        value={o}
                        onChangeText={(v) => setQ(i, { options: q.options.map((x, k) => (k === j ? v : x)) })}
                        testID={`ce-q${i}-o${j}`}
                      />
                    </View>
                  ))}
                </RadioButton.Group>
              </Card.Content>
              <Card.Actions>
                <IconButton icon="delete" onPress={() => setQuestions((qs) => qs.filter((_, j) => j !== i))} disabled={questions.length === 1} />
              </Card.Actions>
            </Card>
          ))
        : null}
      {kind === 'exercise' && questions.length < 10 ? (
        <Button icon="plus" onPress={() => setQuestions((qs) => [...qs, { prompt: '', options: ['', '', ''], answer: 0 }])} testID="ce-add-q">
          {t('content.add_question')}
        </Button>
      ) : null}
      {error ? <HelperText type="error" testID="ce-error">{error}</HelperText> : null}
      <Button mode="contained" icon="content-save" onPress={save} loading={busy} disabled={busy} testID="ce-save">
        {t('common.save')}
      </Button>
    </>
  );
}
