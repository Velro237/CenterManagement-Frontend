import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { isExerciseTabItem, ruleText, type ContentItem } from '@/api/learning';
import { ExercisePlayer } from '@/features/learn/ExercisePlayer';
import { tabsForRole } from '@/navigation/roles';
import { renderWithProviders } from './test-utils';

jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const test: ContentItem = {
  id: 'u1', scope: 'global', centre_id: null, kind: 'exercise', level: 'A1', skill: 'mixed', book_ref: null, title: 'Gesamttest A1', is_free_sample: false,
  body: {
    set: 'uebungen',
    area: 'test',
    rule: { de: 'Ein Test über alles aus A1.', fr: 'Un test sur tout le niveau A1.' },
    questions: [
      { id: 'q1', type: 'gap', prompt: 'Wir ___ Deutsch.', area: 'grammar' },
      { id: 'q2', type: 'mcq', prompt: 'Was trinkt man?', options: ['Tee', 'Brot'], area: 'vocab' },
    ],
  },
};

describe('Übungen', () => {
  it('is a student tab behind the student app module', () => {
    expect(tabsForRole('student', ['student_app'])).toContain('exercises');
    expect(tabsForRole('student', ['homework'])).not.toContain('exercises');
    expect(tabsForRole('teacher')).not.toContain('exercises');
  });

  it('takes global grammar / vocab / tests out of the Learn tab, keeps the centre’s own items there', () => {
    expect(isExerciseTabItem({ scope: 'global', kind: 'exercise', skill: 'grammar' })).toBe(true);
    expect(isExerciseTabItem({ scope: 'global', kind: 'exercise', skill: 'mixed' })).toBe(true);
    expect(isExerciseTabItem({ scope: 'global', kind: 'exercise', skill: 'lesen' })).toBe(false);
    expect(isExerciseTabItem({ scope: 'centre', kind: 'exercise', skill: 'grammar' })).toBe(false);
    expect(isExerciseTabItem({ scope: 'global', kind: 'lesson', skill: 'grammar' })).toBe(false);
  });

  it('shows the rule in the UI language, German otherwise', () => {
    expect(ruleText(test.body.rule, 'fr')).toBe('Un test sur tout le niveau A1.');
    expect(ruleText(test.body.rule, 'en')).toBe('Ein Test über alles aus A1.');
    expect(ruleText(undefined, 'de')).toBeNull();
  });

  it('shows the rule and the score per area after a Gesamttest', async () => {
    const onSubmit = jest.fn().mockResolvedValue({
      attempt_id: 'a', score: 1, max_score: 2, pct: 50, script: null,
      details: [{ id: 'q1', correct: true, given: 'lernen', expected: ['lernen'] }, { id: 'q2', correct: false, given: 1, expected: 0 }],
    });
    await renderWithProviders(<ExercisePlayer item={test} onSubmit={onSubmit} />);
    expect(screen.getByTestId('exercise-rule')).toHaveTextContent(/Un test sur tout le niveau A1/);
    await fireEvent.changeText(screen.getByTestId('gap-q1'), 'lernen');
    await fireEvent.press(screen.getByText('Brot'));
    await fireEvent.press(screen.getByTestId('exercise-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const areas = await screen.findByTestId('exercise-areas');
    expect(areas).toHaveTextContent(/Grammaire : 1\/1 juste/);
    expect(areas).toHaveTextContent(/Vocabulaire : 0\/1 juste/);
  });
});
