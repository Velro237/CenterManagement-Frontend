import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import {
  blankQuestion,
  dueIso,
  type EditableQuestion,
  filterStudents,
  fromDraft,
  inClassRows,
  type OverviewStudent,
  questionProblems,
  timeLeft,
  toBodyAndKey,
} from '@/api/assignments';
import { notificationText } from '@/features/common/notificationText';
import { ExercisePlayer } from '@/features/learn/ExercisePlayer';
import { QuestionEditor } from '@/features/teacher/QuestionEditor';
import i18n from '@/i18n';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const q = (over: Partial<EditableQuestion>): EditableQuestion => ({
  ...blankQuestion(1),
  ...over,
});

describe('question editor model', () => {
  it('converts editor questions to body + key (ids renumbered, gap alternatives, sorted multi)', () => {
    const { body, answers } = toBodyAndKey([
      q({
        id: 'q7',
        type: 'mcq',
        prompt: ' Haus? ',
        options: ['der', 'die', 'das'],
        correct: [2],
      }),
      q({
        id: 'q3',
        type: 'multi',
        prompt: 'Verben',
        options: ['gehen', 'Tisch', 'essen'],
        correct: [2, 0],
      }),
      q({
        id: 'q9',
        type: 'gap',
        prompt: 'Ich ___ Paul.',
        options: [],
        accepted: 'heiße, heisse ,',
      }),
      q({ id: 'q4', type: 'text', prompt: 'Warum?', options: [] }),
    ]);
    expect(body.questions.map((x) => x.id)).toEqual(['q1', 'q2', 'q3', 'q4']);
    expect(body.questions[0]).toEqual({
      id: 'q1',
      type: 'mcq',
      prompt: 'Haus?',
      options: ['der', 'die', 'das'],
    });
    expect(answers).toEqual({ q1: 2, q2: [0, 2], q3: ['heiße', 'heisse'] });
  });

  it('flags missing prompt, options, correct answer and gap solution', () => {
    const p = questionProblems([
      q({ id: 'q1', type: 'mcq', prompt: '', options: ['a', ''], correct: [] }),
      q({
        id: 'q2',
        type: 'gap',
        prompt: 'x ___',
        options: [],
        accepted: ' , ',
      }),
      q({
        id: 'q3',
        type: 'multi',
        prompt: 'ok',
        options: ['a', 'b'],
        correct: [1],
      }),
    ]);
    expect(p).toEqual([
      { id: 'q1', problem: 'prompt' },
      { id: 'q1', problem: 'options' },
      { id: 'q1', problem: 'correct' },
      { id: 'q2', problem: 'accepted' },
    ]);
  });

  it('maps an AI draft back to editable questions', () => {
    const e = fromDraft({
      title: 't',
      instructions: '',
      questions: [
        { id: 'q1', type: 'mcq', prompt: 'a', options: ['x', 'y'] },
        { id: 'q2', type: 'gap', prompt: '___' },
        { id: 'q3', type: 'multi', prompt: 'b', options: ['x', 'y', 'z'] },
      ],
      answers: { q1: 1, q2: ['Haus', 'Häuser'], q3: [0, 2] },
    });
    expect(e[0].correct).toEqual([1]);
    expect(e[1].accepted).toBe('Haus, Häuser');
    expect(e[2].correct).toEqual([0, 2]);
  });
});

describe('deadlines and overview helpers', () => {
  it('builds an ISO deadline and rejects bad input', () => {
    expect(dueIso('2026-12-20', '18:30')).toBe(new Date('2026-12-20T18:30:00').toISOString());
    expect(dueIso('2026-12-20', '25:00')).toBeNull();
    expect(dueIso('20.12.2026', '18:00')).toBeNull();
  });

  it('rounds the time left', () => {
    const now = new Date('2026-12-17T10:00:00Z');
    expect(timeLeft('2026-12-17T10:30:00Z', now)).toEqual({
      unit: 'minutes',
      n: 30,
    });
    expect(timeLeft('2026-12-18T09:00:00Z', now)).toEqual({
      unit: 'hours',
      n: 23,
    });
    expect(timeLeft('2026-12-21T10:00:00Z', now)).toEqual({
      unit: 'days',
      n: 4,
    });
    expect(timeLeft('2026-12-17T09:00:00Z', now)).toBe('passed');
    expect(timeLeft(null, now)).toBeNull();
  });

  const st = (id: string, over: Partial<OverviewStudent>): OverviewStudent => ({
    student_id: id,
    full_name: id,
    submission_id: null,
    state: 'open',
    late: false,
    submitted_at: null,
    auto_score: null,
    ai_score: null,
    teacher_score: null,
    score: null,
    in_class: false,
    has_text: false,
    files: 0,
    has_audio: false,
    attempts: 0,
    ...over,
  });
  it('filters the overview', () => {
    const rows = [st('a', { state: 'missing' }), st('b', { state: 'auto_graded' }), st('c', { state: 'graded', late: true }), st('d', { state: 'open' })];
    expect(filterStudents(rows, 'missing').map((r) => r.student_id)).toEqual(['a', 'd']);
    expect(filterStudents(rows, 'to_grade').map((r) => r.student_id)).toEqual(['b']);
    expect(filterStudents(rows, 'late').map((r) => r.student_id)).toEqual(['c']);
  });

  it('validates in-class scores (comma decimals, empty skipped, out of range refused)', () => {
    expect(inClassRows({ a: '12,5', b: '', c: '20' }, 20)).toEqual([
      { student_id: 'a', score: 12.5 },
      { student_id: 'c', score: 20 },
    ]);
    expect(inClassRows({ a: '21' }, 20)).toBeNull();
  });

  it('notification text uses the reminder stage', async () => {
    await i18n.changeLanguage('de');
    expect(
      notificationText(i18n.t, 'assignment_due_soon', {
        title: 'Artikel',
        stage: 'today',
        due_at: '2026-12-17T22:59:00Z',
      }),
    ).toContain('Heute fällig');
    expect(
      notificationText(i18n.t, 'assignment_due_soon', {
        title: 'Artikel',
        stage: 'day_before',
        due_at: '2026-12-17T22:59:00Z',
      }),
    ).toContain('Morgen fällig');
  });
});

describe('components', () => {
  it('question editor switches type and marks the correct answer', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<QuestionEditor value={[blankQuestion(1)]} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId('qe-0-type-multi'));
    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ type: 'multi', correct: [] })]);
    await fireEvent.press(screen.getByTestId('qe-0-correct-1'));
    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ correct: [1] })]);
    await fireEvent.press(screen.getByTestId('qe-add'));
    expect(onChange.mock.calls.at(-1)[0]).toHaveLength(2);
  });

  it('exercise player answers multi and open questions, hides retry without attempts', async () => {
    const onSubmit = jest.fn().mockResolvedValue({
      attempt_id: 'x',
      score: 1,
      max_score: 1,
      pct: 100,
      script: null,
      details: [
        { id: 'm', correct: true, given: [0, 2] },
        { id: 't', correct: null, given: 'frei' },
      ],
    });
    await renderWithProviders(
      <ExercisePlayer
        item={{
          skill: 'mixed',
          body: {
            questions: [
              {
                id: 'm',
                type: 'multi',
                prompt: 'Verben',
                options: ['gehen', 'Tisch', 'essen'],
              },
              { id: 't', type: 'text', prompt: 'Warum?' },
            ],
          },
        }}
        onSubmit={onSubmit}
        canRetry={false}
      />,
    );
    await fireEvent.press(screen.getByTestId('opt-m-0'));
    await fireEvent.press(screen.getByTestId('opt-m-2'));
    await fireEvent.changeText(screen.getByTestId('open-t'), 'frei');
    await fireEvent.press(screen.getByTestId('exercise-submit'));
    expect(await screen.findByTestId('exercise-result')).toBeTruthy();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ m: [0, 2], t: 'frei' }));
    expect(screen.queryByTestId('exercise-retry')).toBeNull();
  });
});
