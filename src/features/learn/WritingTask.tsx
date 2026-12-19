import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';

import { correctWriting, type ContentItem, type WritingFeedback } from '@/api/learning';
import { ApiError } from '@/lib/functions';

import { WritingFeedbackView } from './WritingFeedbackView';
import { errorText } from '@/lib/errors';

export function wordCount(s: string): number {
  return s.trim() ? s.trim().split(/\s+/).length : 0;
}

export function WritingTask({ item, centreId, correct = correctWriting }: { item: ContentItem; centreId: string | null; correct?: typeof correctWriting }) {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const min = item.body.min_words ?? 40;
  const words = wordCount(text);

  const submit = async () => {
    if (words < 3) {
      setError(t('writing.too_short'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await correct({ content_item_id: item.id, text, lang: i18n.language, centre_id: centreId });
      setFeedback(r.feedback);
      setRemaining(r.remaining_today);
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'rate_limited' ? t('writing.limit') : errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card mode="outlined">
        <Card.Content>
          <Text testID="writing-task">{item.body.task}</Text>
          <Text variant="bodySmall">{t('writing.min_words', { count: min })}</Text>
        </Card.Content>
      </Card>
      <TextInput mode="outlined" multiline numberOfLines={10} value={text} onChangeText={setText} label={t('writing.your_text')} testID="writing-input" />
      <HelperText type={words < min ? 'info' : 'info'} testID="writing-count">
        {t('writing.words', { count: words, min })}
      </HelperText>
      {error ? <HelperText type="error" testID="writing-error-msg">{error}</HelperText> : null}
      <Button mode="contained" icon="robot" onPress={submit} loading={busy} disabled={busy} testID="writing-correct">
        {t('writing.correct')}
      </Button>
      {remaining !== null ? <Text variant="bodySmall">{t('writing.remaining', { count: remaining })}</Text> : null}
      {feedback ? <WritingFeedbackView f={feedback} /> : null}
    </>
  );
}
