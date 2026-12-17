import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import type { ContentItem } from '@/api/learning';
import type { Readiness } from '@/api/practice';
import { NOUNS } from '@/content/nouns';
import { DICTATION, SENTENCES, VERBS } from '@/content/games';
import { GameRunner } from '@/features/practice/GameRunner';
import { Conjugation, DerDieDas, SentenceBuilder } from '@/features/practice/Games';
import { dictationDiff, nounRound, norm, seeded, sentenceCorrect, shuffle, stars } from '@/features/practice/logic';
import { formatRemaining, MockExam } from '@/features/practice/MockExam';
import { ReadinessCard } from '@/features/practice/ReadinessCard';
import { ReviewSession } from '@/features/practice/ReviewSession';
import { renderWithProviders } from './test-utils';

jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('game content and logic', () => {
  it('ships 200+ nouns with valid articles and no duplicates', () => {
    expect(NOUNS.length).toBeGreaterThanOrEqual(200);
    expect(NOUNS.every((n) => ['der', 'die', 'das'].includes(n.article))).toBe(true);
    expect(new Set(NOUNS.map((n) => `${n.article} ${n.noun}`)).size).toBe(NOUNS.length);
  });
  it('has sentence, verb (6 forms) and dictation sets for A1–B1', () => {
    for (const lv of ['A1', 'A2', 'B1']) {
      expect(SENTENCES.some((s) => s.level === lv)).toBe(true);
      expect(VERBS.some((s) => s.level === lv)).toBe(true);
      expect(DICTATION.some((s) => s.level === lv)).toBe(true);
    }
    expect(VERBS.every((v) => v.forms.length === 6)).toBe(true);
  });
  it('shuffles deterministically with a seed and keeps all items', () => {
    const a = shuffle([1, 2, 3, 4, 5], seeded(1));
    expect(shuffle([1, 2, 3, 4, 5], seeded(1))).toEqual(a);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(nounRound(10, seeded(3)).map((n) => n.noun)).size).toBe(10);
  });
  it('normalises answers and diffs dictations word by word', () => {
    expect(norm('  Ich  heiße Paul. ')).toBe('ich heisse paul');
    expect(dictationDiff('Der Bus fährt um acht Uhr.', 'der bus fahrt um acht uhr')).toEqual([
      { word: 'Der', ok: true }, { word: 'Bus', ok: true }, { word: 'fährt', ok: false }, { word: 'um', ok: true }, { word: 'acht', ok: true }, { word: 'Uhr', ok: true },
    ]);
    expect(sentenceCorrect(['Wo', 'wohnst', 'du', '?'], ['Wo', 'wohnst', 'du', '?'])).toBe(true);
    expect(stars(9, 10)).toBe(3);
    expect(stars(4, 10)).toBe(0);
  });
  it('formats the countdown', () => {
    expect(formatRemaining(65_000)).toBe('1:05');
    expect(formatRemaining(-5)).toBe('0:00');
  });
});

describe('games', () => {
  it('der/die/das scores answers and reports missed nouns as review cards', async () => {
    const onDone = jest.fn();
    await renderWithProviders(<DerDieDas level="A1" count={2} rnd={seeded(7)} onDone={onDone} />);
    const round = nounRound(2, seeded(7));
    await fireEvent.press(screen.getByTestId(`ddd-${round[0].article}`));
    expect(screen.getByTestId('ddd-feedback')).toHaveTextContent(`Juste : ${round[0].article} ${round[0].noun}`);
    const wrong = (['der', 'die', 'das'] as const).find((a) => a !== round[1].article)!;
    await fireEvent.press(screen.getByTestId(`ddd-${wrong}`));
    expect(onDone).toHaveBeenCalledWith(1, 2, [{ kind: 'noun', front: round[1].noun, back: `${round[1].article} ${round[1].noun}`, hint: round[1].fr }]);
  });

  it('sentence builder checks the tapped word order', async () => {
    const onDone = jest.fn();
    await renderWithProviders(<SentenceBuilder level="A1" count={1} rnd={seeded(2)} onDone={onDone} />);
    const s = shuffle(SENTENCES.filter((x) => x.level === 'A1'), seeded(2))[0];
    for (let k = 0; k < s.words.length; k++) await fireEvent.press(screen.getByTestId(`sb-word-${k}`));
    await fireEvent.press(screen.getByTestId('sb-check'));
    expect(onDone).toHaveBeenCalledWith(1, 1, []);
  });

  it('conjugation accepts the right form', async () => {
    const onDone = jest.fn();
    const rnd = seeded(5);
    await renderWithProviders(<Conjugation level="A1" count={1} rnd={rnd} onDone={onDone} />);
    const prompt = String(screen.getByTestId('conj-prompt').props.children.join(''));
    const verb = VERBS.find((v) => prompt.startsWith(`${v.inf} →`))!;
    const person = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'].findIndex((p) => prompt.includes(`→ ${p} …`));
    await fireEvent.changeText(screen.getByTestId('conj-input'), verb.forms[person]);
    await fireEvent.press(screen.getByTestId('conj-check'));
    expect(onDone).toHaveBeenCalledWith(1, 1, []);
  });

  it('GameRunner submits the score with duration and shows cards added', async () => {
    const submit = jest.fn().mockResolvedValue({ id: 'g', cards_added: 1, best: 0.5 });
    await renderWithProviders(<GameRunner game="der_die_das" level="A1" centreId="c1" submit={submit} />);
    for (let k = 0; k < 10; k++) {
      const noun = String(screen.getByTestId('ddd-noun').props.children);
      const n = NOUNS.find((x) => x.noun === noun)!;
      await fireEvent.press(screen.getByTestId(`ddd-${k === 0 ? (['der', 'die', 'das'] as const).find((a) => a !== n.article)! : n.article}`));
    }
    await waitFor(() => expect(screen.getByTestId('game-cards')).toHaveTextContent('1 carte(s) ajoutée(s) à vos révisions'));
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ game: 'der_die_das', score: 9, max: 10, level: 'A1', centreId: 'c1', durationMs: expect.any(Number) }));
    expect(submit.mock.calls[0][0].missed).toHaveLength(1);
  });
});

describe('ReviewSession', () => {
  it('reveals the answer and sends SM-2 grades', async () => {
    const answer = jest.fn().mockResolvedValue({ interval_days: 1 });
    const items = [
      { source: 'card' as const, id: 'c1', front: 'Tisch', back: 'der Tisch', wrong: null, hint: 'la table', kind: 'noun' },
      { source: 'mistake' as const, id: 'm1', front: 'Ich bin gegangen.', back: 'Ich bin gegangen.', wrong: 'Ich habe gegangen.', hint: 'Bewegung → sein', kind: 'grammar' },
    ];
    await renderWithProviders(<ReviewSession items={items} answer={answer} />);
    await fireEvent.press(screen.getByTestId('review-show'));
    expect(screen.getByTestId('review-back')).toHaveTextContent('der Tisch');
    await act(async () => fireEvent.press(screen.getByTestId('review-good')));
    expect(answer).toHaveBeenCalledWith('card', 'c1', 4);
    expect(screen.getByTestId('review-front')).toHaveTextContent('Ich habe gegangen.');
    await fireEvent.press(screen.getByTestId('review-show'));
    await act(async () => fireEvent.press(screen.getByTestId('review-again')));
    expect(answer).toHaveBeenLastCalledWith('mistake', 'm1', 1);
    expect(screen.getByText('Session terminée : 2 carte(s) révisée(s)')).toBeTruthy();
  });
  it('shows an empty state when nothing is due', async () => {
    await renderWithProviders(<ReviewSession items={[]} />);
    expect(screen.getByText('Rien à réviser maintenant')).toBeTruthy();
  });
});

describe('ReadinessCard', () => {
  it('shows per-skill scores and the ready verdict', async () => {
    const r: Readiness = {
      level: 'B1', overall: 66, complete: true, ready: false, last_mock: { total_pct: 62, passed: true, at: '2026-12-01' },
      skills: { horen: { score: 55, mock: 50, practice: 62 }, lesen: { score: 80, mock: 80, practice: null }, schreiben: { score: 64, mock: 60, practice: 70 }, sprechen: { score: 65, mock: 65, practice: null } },
    };
    await renderWithProviders(<ReadinessCard r={r} />);
    expect(screen.getByTestId('readiness-horen')).toHaveTextContent('Hören55 %');
    expect(screen.getByText('Pas encore')).toBeTruthy();
    expect(screen.getByText('Dernier examen blanc : 62 %')).toBeTruthy();
  });
});

const mock: ContentItem = {
  id: 'mx', scope: 'global', centre_id: null, kind: 'mock_exam' as never, level: 'A1', skill: 'mixed' as never, book_ref: null, title: 'Examen blanc A1', is_free_sample: false,
  body: {
    modules: {
      lesen: { minutes: 25, text: 'Text A', questions: [{ id: 'q1', type: 'mcq', prompt: 'Wie lange?', options: ['2 Tage', '2 Wochen'] }] },
      schreiben: { minutes: 20, task: 'Schreiben Sie eine Einladung.', min_words: 30 },
    },
  } as never,
};

describe('MockExam', () => {
  it('starts, submits Lesen and Schreiben, finishes with <60 % flags', async () => {
    const api = {
      startMock: jest.fn().mockResolvedValue({ attempt_id: 'att', started_at: '2026-12-17T08:00:00Z', deadline_at: '2099-01-01T00:00:00Z', modules: {} }),
      submitMockModule: jest.fn().mockResolvedValue({ score: 1, max: 1, pct: 100, late: false, details: [{ id: 'q1', correct: true, given: 1, expected: 1, explanation: null }] }),
      gradeMockModule: jest.fn().mockResolvedValue({ module: 'schreiben', result: { score: 9, max: 20, pct: 45, late: false } }),
      finishMock: jest.fn().mockResolvedValue({ total_pct: 72.5, passed: true, low_modules: ['schreiben'], modules: { lesen: { score: 1, max: 1, pct: 100, late: false }, schreiben: { score: 9, max: 20, pct: 45, late: false } } }),
    };
    await renderWithProviders(<MockExam item={mock} centreId="c1" api={api} />);
    await act(async () => fireEvent.press(screen.getByTestId('mock-start')));
    expect(api.startMock).toHaveBeenCalledWith('mx', 'c1');
    await fireEvent.press(screen.getByTestId('opt-q1-1'));
    await act(async () => fireEvent.press(screen.getByTestId('exercise-submit')));
    expect(api.submitMockModule).toHaveBeenCalledWith('att', 'lesen', { q1: 1 });
    expect(screen.getByTestId('mock-done-lesen')).toHaveTextContent(/100 %/);
    await fireEvent.press(screen.getByTestId('mock-tab-schreiben'));
    await fireEvent.changeText(screen.getByTestId('mock-writing-input'), 'Liebe Ines, ich mache am Samstag eine Party.');
    await act(async () => fireEvent.press(screen.getByTestId('mock-writing-submit')));
    expect(api.gradeMockModule).toHaveBeenCalledWith('att', 'schreiben', 'Liebe Ines, ich mache am Samstag eine Party.', 'fr');
    expect(screen.getByTestId('mock-done-schreiben')).toHaveTextContent(/45 %/);
    await act(async () => fireEvent.press(screen.getByTestId('mock-finish')));
    expect(screen.getByTestId('mock-finished')).toHaveTextContent(/Résultat : 72.5 %/);
    expect(screen.getByTestId('mock-score-schreiben')).toHaveTextContent(/< 60 %/);
    expect(screen.getByTestId('mock-score-lesen')).toHaveTextContent(/OK/);
    expect(screen.getByTestId('mock-low')).toBeTruthy();
  });
});
