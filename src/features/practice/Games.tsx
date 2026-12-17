import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, Chip, HelperText, ProgressBar, Text, TextInput } from 'react-native-paper';

import { DICTATION, PERSONS, SENTENCES, VERBS } from '@/content/games';
import type { Noun } from '@/content/nouns';
import { speakGerman } from '@/lib/speech';

import { dictationDiff, nounRound, norm, sentenceCorrect, shuffle } from './logic';

export interface Missed {
  kind: 'noun' | 'vocab' | 'verb';
  front: string;
  back: string;
  hint?: string;
}
export interface GameProps {
  level: string;
  rnd?: () => number;
  onDone: (score: number, max: number, missed: Missed[]) => void;
}

function Progress({ i, n, score }: { i: number; n: number; score: number }) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 4 }}>
      <Text variant="labelMedium" testID="game-progress">
        {t('games.progress', { i: Math.min(i + 1, n), n, score })}
      </Text>
      <ProgressBar progress={n ? i / n : 0} />
    </View>
  );
}

const ARTICLE_COLOR = { der: '#1565C0', die: '#C62828', das: '#2E7D32' } as const;

/** der / die / das: 10 random nouns from the 200-noun list. */
export function DerDieDas({ rnd, onDone, count = 10 }: GameProps & { count?: number }) {
  const { t } = useTranslation();
  const [round] = useState<Noun[]>(() => nounRound(count, rnd));
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<Missed[]>([]);
  const [last, setLast] = useState<{ ok: boolean; answer: string } | null>(null);
  const cur = round[i];

  const pick = (a: Noun['article']) => {
    const ok = a === cur.article;
    const nextScore = score + (ok ? 1 : 0);
    const nextMissed = ok ? missed : [...missed, { kind: 'noun' as const, front: cur.noun, back: `${cur.article} ${cur.noun}`, hint: cur.fr }];
    setScore(nextScore);
    setMissed(nextMissed);
    setLast({ ok, answer: `${cur.article} ${cur.noun}` });
    if (i + 1 >= round.length) onDone(nextScore, round.length, nextMissed);
    else setI(i + 1);
  };

  return (
    <>
      <Progress i={i} n={round.length} score={score} />
      <Card mode="outlined">
        <Card.Content style={{ alignItems: 'center', gap: 4 }}>
          <Text variant="displaySmall" testID="ddd-noun">
            {cur.noun}
          </Text>
          <Text variant="bodySmall">{cur.fr}</Text>
        </Card.Content>
      </Card>
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
        {(['der', 'die', 'das'] as const).map((a) => (
          <Button key={a} mode="contained" buttonColor={ARTICLE_COLOR[a]} onPress={() => pick(a)} testID={`ddd-${a}`} style={{ flex: 1 }}>
            {a}
          </Button>
        ))}
      </View>
      {last ? (
        <HelperText type={last.ok ? 'info' : 'error'} testID="ddd-feedback">
          {last.ok ? t('games.right', { answer: last.answer }) : t('games.wrong_answer', { answer: last.answer })}
        </HelperText>
      ) : null}
    </>
  );
}

function byLevel<T extends { level: string }>(items: T[], level: string): T[] {
  const order = ['A1', 'A2', 'B1', 'B2', 'C1'];
  const max = order.indexOf(level);
  const ok = items.filter((x) => order.indexOf(x.level) <= (max < 0 ? 0 : max));
  return ok.length ? ok : items;
}

/** Sentence building: tap the words in the right order. */
export function SentenceBuilder({ level, rnd, onDone, count = 5 }: GameProps & { count?: number }) {
  const { t } = useTranslation();
  const [round] = useState(() => shuffle(byLevel(SENTENCES, level), rnd).slice(0, count));
  const [i, setI] = useState(0);
  const [pool, setPool] = useState(() => shuffle(round[0].words.map((w, k) => ({ w, k })), rnd));
  const [built, setBuilt] = useState<{ w: string; k: number }[]>([]);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<Missed[]>([]);
  const [last, setLast] = useState<{ ok: boolean; answer: string } | null>(null);
  const cur = round[i];

  const check = () => {
    const ok = sentenceCorrect(
      built.map((b) => b.w),
      cur.words,
    );
    const s = score + (ok ? 1 : 0);
    const m = ok ? missed : [...missed, { kind: 'vocab' as const, front: cur.fr, back: cur.words.join(' ').replace(/ ([.,?!])/g, '$1') }];
    setScore(s);
    setMissed(m);
    setLast({ ok, answer: cur.words.join(' ').replace(/ ([.,?!])/g, '$1') });
    if (i + 1 >= round.length) return onDone(s, round.length, m);
    setI(i + 1);
    setBuilt([]);
    setPool(shuffle(round[i + 1].words.map((w, k) => ({ w, k })), rnd));
  };

  return (
    <>
      <Progress i={i} n={round.length} score={score} />
      <Text>{t('games.sentence_hint')}</Text>
      <Text variant="titleMedium" testID="sb-fr">
        {cur.fr}
      </Text>
      <Card mode="outlined">
        <Card.Content style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, minHeight: 48 }} testID="sb-built">
          {built.map((b, j) => (
            <Chip key={`${b.k}`} onPress={() => (setBuilt(built.filter((_, x) => x !== j)), setPool([...pool, b]))} testID={`sb-built-${j}`}>
              {b.w}
            </Chip>
          ))}
        </Card.Content>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {pool.map((p, j) => (
          <Chip key={`${p.k}`} mode="outlined" onPress={() => (setPool(pool.filter((_, x) => x !== j)), setBuilt([...built, p]))} testID={`sb-word-${p.k}`}>
            {p.w}
          </Chip>
        ))}
      </View>
      <Button mode="contained" onPress={check} disabled={pool.length > 0} testID="sb-check">
        {t('learn.check')}
      </Button>
      {last ? (
        <HelperText type={last.ok ? 'info' : 'error'} testID="sb-feedback">
          {last.ok ? t('games.right_short') : t('games.wrong_answer', { answer: last.answer })}
        </HelperText>
      ) : null}
    </>
  );
}

/** Conjugation: type the present-tense form for a random person. */
export function Conjugation({ level, rnd = Math.random, onDone, count = 8 }: GameProps & { count?: number }) {
  const { t } = useTranslation();
  const [round] = useState(() =>
    shuffle(byLevel(VERBS, level), rnd)
      .slice(0, count)
      .map((v) => ({ v, p: Math.floor(rnd() * PERSONS.length) })),
  );
  const [i, setI] = useState(0);
  const [value, setValue] = useState('');
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<Missed[]>([]);
  const [last, setLast] = useState<{ ok: boolean; answer: string } | null>(null);
  const cur = round[i];

  const check = () => {
    const answer = cur.v.forms[cur.p];
    const ok = norm(value) === norm(answer);
    const s = score + (ok ? 1 : 0);
    const m = ok ? missed : [...missed, { kind: 'verb' as const, front: `${PERSONS[cur.p]} … (${cur.v.inf})`, back: `${PERSONS[cur.p]} ${answer}`, hint: cur.v.fr }];
    setScore(s);
    setMissed(m);
    setLast({ ok, answer: `${PERSONS[cur.p]} ${answer}` });
    setValue('');
    if (i + 1 >= round.length) onDone(s, round.length, m);
    else setI(i + 1);
  };

  return (
    <>
      <Progress i={i} n={round.length} score={score} />
      <Card mode="outlined">
        <Card.Content style={{ alignItems: 'center' }}>
          <Text variant="headlineSmall" testID="conj-prompt">
            {cur.v.inf} → {PERSONS[cur.p]} …
          </Text>
          <Text variant="bodySmall">{cur.v.fr}</Text>
        </Card.Content>
      </Card>
      <TextInput mode="outlined" value={value} onChangeText={setValue} onSubmitEditing={check} autoCapitalize="none" autoCorrect={false} label={t('games.your_form')} testID="conj-input" />
      <Button mode="contained" onPress={check} disabled={!value.trim()} testID="conj-check">
        {t('learn.check')}
      </Button>
      {last ? (
        <HelperText type={last.ok ? 'info' : 'error'} testID="conj-feedback">
          {last.ok ? t('games.right', { answer: last.answer }) : t('games.wrong_answer', { answer: last.answer })}
        </HelperText>
      ) : null}
    </>
  );
}

/** Dictation: listen (TTS), type, compare word by word. */
export function Dictation({ level, rnd, onDone, count = 4, speak = speakGerman }: GameProps & { count?: number; speak?: (s: string, rate?: number) => void }) {
  const { t } = useTranslation();
  const [round] = useState(() => shuffle(byLevel(DICTATION, level), rnd).slice(0, count));
  const [i, setI] = useState(0);
  const [value, setValue] = useState('');
  const [score, setScore] = useState(0);
  const [max, setMax] = useState(0);
  const [missed, setMissed] = useState<Missed[]>([]);
  const [diff, setDiff] = useState<{ word: string; ok: boolean }[] | null>(null);
  const cur = round[i];

  const check = () => {
    const d = dictationDiff(cur.text, value);
    const good = d.filter((w) => w.ok).length;
    const s = score + good;
    const mx = max + d.length;
    const m = good === d.length ? missed : [...missed, { kind: 'vocab' as const, front: t('games.dictation_card'), back: cur.text }];
    setDiff(d);
    setScore(s);
    setMax(mx);
    setMissed(m);
    setValue('');
    if (i + 1 >= round.length) onDone(s, mx, m);
    else setI(i + 1);
  };

  return (
    <>
      <Progress i={i} n={round.length} score={score} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button mode="contained" icon="play-circle" onPress={() => speak(cur.text, 0.8)} testID="dict-play">
          {t('learn.play')}
        </Button>
        <Button icon="tortoise" onPress={() => speak(cur.text, 0.55)}>
          {t('games.slow')}
        </Button>
      </View>
      <TextInput mode="outlined" multiline value={value} onChangeText={setValue} label={t('games.write_heard')} testID="dict-input" />
      <Button mode="contained" onPress={check} disabled={!value.trim()} testID="dict-check">
        {t('learn.check')}
      </Button>
      {diff ? (
        <Text testID="dict-feedback">
          {diff.map((w, k) => (
            <Text key={k} style={{ color: w.ok ? '#2E7D32' : '#C62828', fontWeight: w.ok ? '400' : '700' }}>
              {w.word}{' '}
            </Text>
          ))}
        </Text>
      ) : null}
    </>
  );
}
