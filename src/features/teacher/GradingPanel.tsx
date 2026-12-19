import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';

import type { AiFeedback } from '@/api/teacher';
import { errorText } from '@/lib/errors';

export function AiFeedbackCard({ feedback, score, max }: { feedback: AiFeedback; score: number | null; max: number }) {
  const { t } = useTranslation();
  return (
    <Card mode="contained" testID="ai-feedback">
      <Card.Title title={t('grading.ai_suggestion')} subtitle={score != null ? `${t('grading.ai_score')} : ${score}/${max}` : undefined} />
      <Card.Content style={{ gap: 6 }}>
        {feedback.corrected_text ? <Text style={{ fontStyle: 'italic' }}>{feedback.corrected_text}</Text> : null}
        {(feedback.errors ?? []).map((e, i) => (
          <Text key={i}>
            • <Text style={{ textDecorationLine: 'line-through', color: '#C62828' }}>{e.original}</Text> → <Text style={{ color: '#0F9D58', fontWeight: '700' }}>{e.correction}</Text> — {e.explanation}
          </Text>
        ))}
        {(feedback.tips ?? []).map((tip, i) => (
          <Text key={`tip-${i}`}>💡 {tip}</Text>
        ))}
      </Card.Content>
    </Card>
  );
}

/** Teacher confirms/edits the score and feedback. AI pre-grade is shown when available. */
export function GradingPanel({
  maxScore,
  aiScore,
  initialScore,
  initialFeedback,
  onSave,
}: {
  maxScore: number;
  aiScore: number | null;
  initialScore: number | null;
  initialFeedback: string | null;
  onSave: (score: number, feedback: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [score, setScore] = useState(initialScore != null ? String(initialScore) : '');
  const [feedback, setFeedback] = useState(initialFeedback ?? '');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const n = Number(score.replace(',', '.'));
  const invalid = score === '' || !Number.isFinite(n) || n < 0 || n > maxScore;

  return (
    <View style={{ gap: 10 }} testID="grading-panel">
      {aiScore != null ? (
        <Button testID="use-ai-score" mode="text" icon="robot" onPress={() => setScore(String(aiScore))} style={{ alignSelf: 'flex-start' }}>
          {t('grading.use_ai_score')} ({aiScore}/{maxScore})
        </Button>
      ) : null}
      <TextInput testID="grade-score" mode="outlined" label={`${t('grading.score')} / ${maxScore}`} keyboardType="decimal-pad" value={score} onChangeText={setScore} error={score !== '' && invalid} />
      <TextInput testID="grade-feedback" mode="outlined" multiline numberOfLines={4} label={t('grading.feedback')} value={feedback} onChangeText={setFeedback} />
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button
        testID="grade-save"
        mode="contained"
        icon="check"
        disabled={invalid || busy}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          setError(null);
          try {
            await onSave(n, feedback.trim());
            setSaved(true);
          } catch (e) {
            setError(errorText(t, e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {t('grading.save')}
      </Button>
      {saved ? <Text testID="grade-saved">✅ {t('grading.saved')}</Text> : null}
    </View>
  );
}
