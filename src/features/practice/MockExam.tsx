import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import type { ContentItem, ExerciseResult, Question } from '@/api/learning';
import * as practice from '@/api/practice';
import type { MockModule, MockStart, ModuleResult } from '@/api/practice';
import { StatusChip } from '@/components/ui';
import { ExercisePlayer } from '@/features/learn/ExercisePlayer';
import { WritingFeedbackView } from '@/features/learn/WritingFeedbackView';
import { wordCount } from '@/features/learn/WritingTask';
import { ApiError } from '@/lib/functions';
import { useSpeechToText } from '@/lib/speech';
import { errorText } from '@/lib/errors';

export interface MockBody {
  format: string;
  modules: {
    horen?: { minutes: number; script: string; questions: Question[] };
    lesen?: { minutes: number; text: string; questions: Question[] };
    schreiben?: { minutes: number; task: string; min_words: number };
    sprechen?: { minutes: number; tasks: string[] };
  };
}

type Api = Pick<typeof practice, 'startMock' | 'submitMockModule' | 'gradeMockModule' | 'finishMock'>;
type Finished = Awaited<ReturnType<typeof practice.finishMock>>;

export const PASS_PCT = 60;

export function formatRemaining(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function ModuleScore({ module, r }: { module: MockModule; r: ModuleResult }) {
  const { t } = useTranslation();
  const low = r.pct < PASS_PCT;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }} testID={`mock-score-${module}`}>
      <Text>
        {t(`mock.module.${module}`)}: {r.pct} %{r.late ? ` (${t('mock.late')})` : ''}
      </Text>
      <StatusChip label={low ? t('mock.below', { pct: PASS_PCT }) : t('mock.ok')} color={low ? '#C62828' : '#0F9D58'} />
    </View>
  );
}

/** Full mock exam: four timed modules on one deadline, Lesen/Hören auto-scored, Schreiben/Sprechen AI-scored. */
export function MockExam({ item, centreId, api = practice }: { item: ContentItem; centreId: string | null; api?: Api }) {
  const { t, i18n } = useTranslation();
  const body = item.body as unknown as MockBody;
  const modules = practice.MOCK_MODULES.filter((m) => body.modules[m]);
  const [attempt, setAttempt] = useState<MockStart | null>(null);
  const [results, setResults] = useState<Partial<Record<MockModule, ModuleResult>>>({});
  const [active, setActive] = useState<MockModule>(modules[0] ?? 'horen');
  const [finished, setFinished] = useState<Finished | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [spoken, setSpoken] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Record<string, unknown> | null>(null);
  const now = useNow();
  const stt = useSpeechToText((s) => setSpoken((a) => [...a.slice(0, a.length - 1), `${a[a.length - 1] ?? ''} ${s}`.trim()]), item.language);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'rate_limited' ? t('writing.limit') : errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  const start = () =>
    run(async () => {
      const a = await api.startMock(item.id, centreId);
      setAttempt(a);
      setResults(a.modules ?? {});
    });

  if (!attempt) {
    const minutes = modules.reduce((s, m) => s + (body.modules[m]?.minutes ?? 0), 0);
    return (
      <Card mode="outlined" testID="mock-intro">
        <Card.Title title={item.title} subtitle={t('mock.duration', { minutes })} />
        <Card.Content>
          <Text>{t('mock.intro', { pct: PASS_PCT })}</Text>
          {modules.map((m) => (
            <Text key={m}>
              • {t(`mock.module.${m}`)} – {body.modules[m]?.minutes} min
            </Text>
          ))}
          {error ? <HelperText type="error" testID="mock-error">{error}</HelperText> : null}
        </Card.Content>
        <Card.Actions>
          <Button mode="contained" icon="timer-outline" onPress={start} loading={busy} disabled={busy} testID="mock-start">
            {t('mock.start')}
          </Button>
        </Card.Actions>
      </Card>
    );
  }

  if (finished) {
    return (
      <Card mode="contained" testID="mock-finished">
        <Card.Title title={t('mock.total', { pct: finished.total_pct })} subtitle={finished.passed ? t('mock.passed') : t('mock.failed')} />
        <Card.Content style={{ gap: 6 }}>
          {modules.map((m) => {
            const r = finished.modules[m];
            return r ? <ModuleScore key={m} module={m} r={r} /> : <ModuleScore key={m} module={m} r={{ score: 0, max: 0, pct: 0, late: false }} />;
          })}
          {finished.low_modules.length ? <Text testID="mock-low">{t('mock.low_hint', { pct: PASS_PCT })}</Text> : null}
        </Card.Content>
      </Card>
    );
  }

  const remaining = now ? new Date(attempt.deadline_at).getTime() - now : null;
  const done = results[active];
  const mod = body.modules[active];

  const saveResult = (m: MockModule, r: ModuleResult) => setResults((x) => ({ ...x, [m]: r }));

  const submitText = (m: 'schreiben' | 'sprechen', value: string) =>
    run(async () => {
      if (wordCount(value) < 3) throw new Error(t('writing.too_short'));
      const r = await api.gradeMockModule(attempt.attempt_id, m, value, i18n.language);
      saveResult(m, r.result);
      setFeedback((r as { feedback?: Record<string, unknown> }).feedback ?? null);
    });

  return (
    <>
      <Card mode="contained">
        <Card.Content style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="titleMedium">{item.title}</Text>
          <StatusChip
            label={remaining === null ? '…' : remaining > 0 ? t('mock.remaining', { time: formatRemaining(remaining) }) : t('mock.time_up')}
            color={remaining !== null && remaining < 5 * 60_000 ? '#C62828' : '#1565C0'}
          />
        </Card.Content>
      </Card>
      <SegmentedButtons
        value={active}
        onValueChange={(v) => {
          setActive(v as MockModule);
          setFeedback(null);
          setText('');
        }}
        buttons={modules.map((m) => ({ value: m, label: t(`mock.module.${m}`), icon: results[m] ? 'check' : undefined, testID: `mock-tab-${m}` }))}
      />
      {done ? (
        <Card mode="outlined" testID={`mock-done-${active}`}>
          <Card.Content>
            <ModuleScore module={active} r={done} />
            {feedback ? <WritingFeedbackView f={feedback as never} /> : null}
          </Card.Content>
        </Card>
      ) : active === 'horen' || active === 'lesen' ? (
        <ExercisePlayer
          key={active}
          item={{ ...item, skill: active, body: { script: (mod as MockBody['modules']['horen'])?.script, text: (mod as MockBody['modules']['lesen'])?.text, questions: (mod as { questions: Question[] }).questions } }}
          onSubmit={async (answers): Promise<ExerciseResult> => {
            const r = await api.submitMockModule(attempt.attempt_id, active, answers);
            saveResult(active, r);
            return { attempt_id: attempt.attempt_id, score: r.score, max_score: r.max, pct: r.pct, details: (r.details ?? []) as ExerciseResult['details'], script: null };
          }}
        />
      ) : active === 'schreiben' ? (
        <>
          <Card mode="outlined">
            <Card.Content>
              <Text testID="mock-writing-task">{body.modules.schreiben?.task}</Text>
              <Text variant="bodySmall">{t('writing.min_words', { count: body.modules.schreiben?.min_words ?? 30 })}</Text>
            </Card.Content>
          </Card>
          <TextInput mode="outlined" multiline numberOfLines={8} value={text} onChangeText={setText} label={t('writing.your_text')} testID="mock-writing-input" />
          <HelperText type="info">{t('writing.words', { count: wordCount(text), min: body.modules.schreiben?.min_words ?? 30 })}</HelperText>
          <Button mode="contained" icon="send" onPress={() => submitText('schreiben', text)} loading={busy} disabled={busy} testID="mock-writing-submit">
            {t('mock.submit_module')}
          </Button>
        </>
      ) : (
        <>
          {(body.modules.sprechen?.tasks ?? []).map((task, i) => (
            <Card key={i} mode="outlined">
              <Card.Title title={t('mock.task', { n: i + 1 })} />
              <Card.Content style={{ gap: 6 }}>
                <Text>{task}</Text>
                <TextInput
                  mode="outlined"
                  multiline
                  value={spoken[i] ?? ''}
                  onChangeText={(v) => setSpoken((a) => Object.assign([...a], { [i]: v }))}
                  label={stt.supported ? t('mock.speak_or_type') : t('mock.type_answer')}
                  testID={`mock-speak-input-${i}`}
                />
                {stt.supported ? (
                  <Button
                    icon={stt.listening ? 'stop' : 'microphone'}
                    onPress={() => {
                      if (stt.listening) return stt.stop();
                      setSpoken((a) => Object.assign([...a.slice(0, i + 1)], { [i]: a[i] ?? '' }));
                      stt.start();
                    }}
                  >
                    {stt.listening ? t('speaking.listening') : t('speaking.speak')}
                  </Button>
                ) : null}
              </Card.Content>
            </Card>
          ))}
          <Button
            mode="contained"
            icon="send"
            onPress={() => submitText('sprechen', (body.modules.sprechen?.tasks ?? []).map((_, i) => `${i + 1}. ${spoken[i] ?? ''}`).join('\n'))}
            loading={busy}
            disabled={busy}
            testID="mock-speaking-submit"
          >
            {t('mock.submit_module')}
          </Button>
        </>
      )}
      {error ? <HelperText type="error" testID="mock-error">{error}</HelperText> : null}
      <Button
        mode="outlined"
        icon="flag-checkered"
        onPress={() => run(async () => setFinished(await api.finishMock(attempt.attempt_id)))}
        disabled={busy}
        testID="mock-finish"
      >
        {Object.keys(results).length < modules.length ? t('mock.finish_partial', { done: Object.keys(results).length, total: modules.length }) : t('mock.finish')}
      </Button>
    </>
  );
}
