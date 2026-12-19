import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, IconButton, List, Text, TextInput } from 'react-native-paper';

import { speaking as api, type ContentItem, type SpeakingCorrection, type SpeakingSummary } from '@/api/learning';
import { SectionTitle } from '@/components/ui';
import { ApiError } from '@/lib/functions';
import { speak, stopSpeaking, useSpeechToText } from '@/lib/speech';
import { errorText } from '@/lib/errors';

interface Bubble {
  role: 'ai' | 'student';
  text: string;
  correction?: SpeakingCorrection | null;
}

export function SpeakingPractice({ item, centreId, client = api, tts: ttsProp }: { item: ContentItem; centreId: string | null; client?: typeof api; tts?: (t: string) => void }) {
  const tts = React.useMemo(() => ttsProp ?? ((text: string) => speak(text, item.language)), [ttsProp, item.language]);
  const { t, i18n } = useTranslation();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<SpeakingSummary | null>(null);
  const [quota, setQuota] = useState<{ free_tier: boolean; used: number; limit: number } | null>(null);

  const send = useCallback(
    async (text: string) => {
      if (!sessionId || !text.trim()) return;
      setBusy(true);
      setError(null);
      setBubbles((b) => [...b, { role: 'student', text }]);
      setDraft('');
      try {
        const r = await client.turn(sessionId, text, i18n.language);
        setBubbles((b) => {
          const copy = [...b];
          copy[copy.length - 1] = { ...copy[copy.length - 1], correction: r.correction };
          return [...copy, { role: 'ai', text: r.reply }];
        });
        tts(r.reply);
      } catch (e) {
        setError(errorText(t, e));
      } finally {
        setBusy(false);
      }
    },
    [sessionId, client, i18n.language, tts, t],
  );
  const stt = useSpeechToText(send, item.language);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await client.start(item.id, i18n.language, centreId);
      setSessionId(r.session_id);
      setQuota(r.quota);
      setBubbles([{ role: 'ai', text: r.reply }]);
      tts(r.reply);
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'quota_exceeded' ? t('speaking.quota_exceeded') : errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  const finish = async () => {
    if (!sessionId) return;
    setBusy(true);
    stopSpeaking();
    try {
      setSummary((await client.finish(sessionId, i18n.language)).summary);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  if (summary) {
    return (
      <View testID="speaking-summary">
        <Card mode="contained">
          <Card.Title title={t('speaking.score', { score: summary.score })} />
        </Card>
        <SectionTitle>{t('speaking.strengths')}</SectionTitle>
        {summary.strengths.map((s, i) => (
          <List.Item key={i} title={s} titleNumberOfLines={3} left={(p) => <List.Icon {...p} icon="thumb-up-outline" />} onPress={() => undefined} />
        ))}
        <SectionTitle>{t('speaking.errors')}</SectionTitle>
        {summary.errors.length === 0 ? <Text>{t('writing.no_errors')}</Text> : null}
        {summary.errors.map((e, i) => (
          <List.Item key={i} title={`${e.original} → ${e.correction}`} description={e.explanation} titleNumberOfLines={3} onPress={() => undefined} />
        ))}
        <SectionTitle>{t('speaking.vocabulary')}</SectionTitle>
        {summary.vocabulary.map((v, i) => (
          <List.Item key={i} title={v.de} description={v.translation} onPress={() => tts(v.de)} />
        ))}
      </View>
    );
  }

  return (
    <>
      <Card mode="outlined">
        <Card.Content>
          <Text>{item.body.situation}</Text>
          <Text variant="bodySmall">{t('speaking.target', { minutes: item.body.target_minutes ?? 10 })}</Text>
          {quota?.free_tier ? <Text variant="bodySmall" testID="speaking-quota">{t('speaking.quota', { used: quota.used, limit: quota.limit })}</Text> : null}
        </Card.Content>
      </Card>
      {!sessionId ? (
        <Button mode="contained" icon="microphone" onPress={start} loading={busy} disabled={busy} testID="speaking-start">
          {t('speaking.start')}
        </Button>
      ) : null}
      {bubbles.map((b, i) => (
        <View key={i} style={[styles.bubble, b.role === 'ai' ? styles.ai : styles.me]} testID={b.role === 'ai' ? 'bubble-ai' : 'bubble-me'}>
          <Text>{b.text}</Text>
          {b.role === 'ai' ? <IconButton icon="volume-high" size={18} onPress={() => tts(b.text)} accessibilityLabel={t('learn.listen')} /> : null}
          {b.correction ? (
            <Text variant="bodySmall" style={styles.corr} testID="bubble-correction">
              {b.correction.original} → {b.correction.correction}. {b.correction.explanation}
            </Text>
          ) : null}
        </View>
      ))}
      {error ? <HelperText type="error" testID="speaking-error">{error}</HelperText> : null}
      {sessionId ? (
        <>
          {stt.supported ? (
            <Button mode={stt.listening ? 'contained' : 'outlined'} icon={stt.listening ? 'microphone-off' : 'microphone'} onPress={stt.listening ? stt.stop : stt.start} disabled={busy} testID="speaking-mic">
              {stt.listening ? t('speaking.listening') : t('speaking.speak')}
            </Button>
          ) : (
            <HelperText type="info">{t('speaking.no_stt')}</HelperText>
          )}
          <TextInput
            mode="outlined"
            value={draft}
            onChangeText={setDraft}
            placeholder={t('speaking.type_answer')}
            testID="speaking-input"
            right={<TextInput.Icon icon="send" onPress={() => void send(draft)} disabled={busy || !draft.trim()} testID="speaking-send" />}
            onSubmitEditing={() => void send(draft)}
          />
          <Button icon="flag-checkered" onPress={finish} disabled={busy || bubbles.length < 3} testID="speaking-finish">
            {t('speaking.finish')}
          </Button>
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  bubble: { padding: 10, borderRadius: 12, maxWidth: '85%' },
  ai: { alignSelf: 'flex-start', backgroundColor: '#E8F0FE' },
  me: { alignSelf: 'flex-end', backgroundColor: '#E6F4EA' },
  corr: { color: '#B45309', marginTop: 4 },
});
