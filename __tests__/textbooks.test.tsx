import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { type BookHomework, keyRowsFromTable, keyText, openItems, parseKeyText, resultOf } from '@/api/textbooks';
import { BookHomeworkView } from '@/features/textbooks/BookHomeworkView';
import { renderWithProviders } from './test-utils';

const mockSubmit = jest.fn(async () => ({ submission_id: 's1', score: 3, max_score: 4, revealed: false, results: null }));
let mockHw: BookHomework;
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/features/student/StudentAssignment', () => ({ DeadlineBanner: () => null }));
jest.mock('@/api/textbooks', () => ({
  ...jest.requireActual('@/api/textbooks'),
  bookHomework: jest.fn(async () => mockHw),
  submitBookHomework: (...a: unknown[]) => (mockSubmit as (...x: unknown[]) => unknown)(...a),
}));

const base = (over: Partial<BookHomework> = {}): BookHomework => ({
  id: 'a1',
  title: 'Menschen A1 · L2 · 1, 2b',
  instructions: null,
  due_at: '2099-01-01T08:00:00Z',
  max_score: 4,
  class_id: 'c1',
  book: 'Menschen A1',
  lesson_no: 2,
  lesson_title: 'Ich bin Journalistin.',
  audio_path: null,
  revealed: false,
  closed: false,
  submission: null,
  exercises: [
    { id: 'x1', number: '1', page: 10, kind: 'gap', instructions: null, options: [], items: ['1', '2'], key: null },
    { id: 'x2', number: '2b', page: 11, kind: 'choice', instructions: null, options: ['richtig', 'falsch'], items: ['1', '2'], key: null },
  ],
  ...over,
});

describe('textbooks', () => {
  it('reads a typed key, alternatives with |', () => {
    expect(parseKeyText('1 = b\n2: ging | ist gegangen\n\nfoo')).toEqual({
      items: [
        { n: '1', answer: ['b'] },
        { n: '2', answer: ['ging', 'ist gegangen'] },
      ],
      bad: [4],
    });
    expect(keyText([{ n: '1', answer: ['a', 'b'] }])).toBe('1 = a | b');
  });
  it('maps CSV/XLSX headers in German, French or English', () => {
    expect(
      keyRowsFromTable({
        headers: ['Lektion', 'Übung', 'Seite', 'Nr', 'Lösung'],
        rows: [
          ['1', '3a', '12', '1', 'geht'],
          ['', '', '', '', ''],
        ],
      }),
    ).toEqual({ rows: [{ lesson: '1', exercise: '3a', page: '12', item: '1', answer: 'geht' }], missing: [] });
    expect(keyRowsFromTable({ headers: ['leçon', 'exercice'], rows: [] }).missing).toEqual(['item', 'answer']);
  });
  it('counts open items and finds item results', () => {
    expect(openItems(base(), { x1: { '1': 'heiße' }, x2: { '1': 'richtig', '2': ' ' } })).toBe(2);
    expect(resultOf([{ exercise_id: 'x1', n: '2', correct: false }], 'x1', '2')).toBe(false);
    expect(resultOf(null, 'x1', '2')).toBeNull();
  });
  it('student answers gap and choice items and hands in', async () => {
    mockHw = base();
    await renderWithProviders(<BookHomeworkView id="a1" />);
    fireEvent.changeText(await screen.findByTestId('book-input-1-1'), 'heiße');
    await waitFor(() => expect(screen.getByTestId('book-input-1-1').props.value).toBe('heiße'));
    fireEvent.press(screen.getByTestId('book-opt-2b-1-richtig'));
    await waitFor(() => expect(screen.getByTestId('book-opt-2b-1-richtig')).toBeSelected());
    expect(screen.queryByTestId('book-key-1-1')).toBeNull();
    fireEvent.press(screen.getByTestId('book-submit'));
    await waitFor(() => expect(mockSubmit).toHaveBeenCalledWith('a1', { x1: { '1': 'heiße' }, x2: { '1': 'richtig' } }));
  });
  it('after the deadline shows results and the key for wrong items', async () => {
    mockHw = base({
      revealed: true,
      closed: true,
      submission: {
        status: 'auto_graded',
        score: 1,
        answers: { x1: { '1': 'heisse', '2': 'x' } },
        results: [
          { exercise_id: 'x1', n: '1', correct: true },
          { exercise_id: 'x1', n: '2', correct: false },
        ],
        late: false,
        submitted_at: '2026-12-17T10:00:00Z',
      },
      exercises: [
        {
          id: 'x1',
          number: '1',
          page: 10,
          kind: 'gap',
          instructions: null,
          options: [],
          items: ['1', '2'],
          key: [
            { n: '1', answer: ['heiße'] },
            { n: '2', answer: ['kommst'] },
          ],
        },
      ],
    });
    await renderWithProviders(<BookHomeworkView id="a1" />);
    expect(await screen.findByTestId('book-score')).toHaveTextContent(/1\/4/);
    expect(screen.getByTestId('book-key-1-2')).toHaveTextContent('kommst');
    expect(screen.queryByTestId('book-key-1-1')).toBeNull();
    expect(screen.queryByTestId('book-submit')).toBeNull();
  });
});
