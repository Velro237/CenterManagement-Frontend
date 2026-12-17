import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import type { ContentItem } from '@/api/learning';
import { buildContent } from '@/features/learn/ContentEditor';
import { ExercisePlayer } from '@/features/learn/ExercisePlayer';
import { SpeakingPractice } from '@/features/learn/SpeakingPractice';
import { wordCount, WritingTask } from '@/features/learn/WritingTask';
import { renderWithProviders } from './test-utils';

jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const reading: ContentItem = {
  id: 'i1', scope: 'global', centre_id: null, kind: 'exercise', level: 'A1', skill: 'horen', book_ref: null, title: 'Am Busbahnhof', is_free_sample: true,
  body: {
    script: 'Der Bus fährt um neun Uhr.',
    questions: [
      { id: 'q1', type: 'mcq', prompt: 'Wann fährt der Bus?', options: ['Um 8 Uhr', 'Um 9 Uhr'] },
      { id: 'q2', type: 'gap', prompt: 'Der Bus ___ um neun.' },
    ],
  },
};

describe('ExercisePlayer', () => {
  it('plays the Hören script with German TTS', async () => {
    const Speech = jest.requireMock('expo-speech');
    await renderWithProviders(<ExercisePlayer item={reading} onSubmit={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('horen-play'));
    expect(Speech.speak).toHaveBeenCalledWith('Der Bus fährt um neun Uhr.', { language: 'de-DE', rate: 0.85 });
  });

  it('requires all answers, submits them and shows the score + transcript', async () => {
    const onSubmit = jest.fn().mockResolvedValue({
      attempt_id: 'a', score: 1, max_score: 2, pct: 50, script: 'Der Bus fährt um neun Uhr.',
      details: [{ id: 'q1', correct: true, given: 1, expected: 1, explanation: null }, { id: 'q2', correct: false, given: 'fahrt', expected: ['fährt'], explanation: 'Verb fahren: er fährt.' }],
    });
    await renderWithProviders(<ExercisePlayer item={reading} onSubmit={onSubmit} />);
    await fireEvent.press(screen.getByTestId('exercise-submit'));
    expect(screen.getByTestId('exercise-error')).toHaveTextContent('Répondez à toutes les questions.');
    await fireEvent.press(screen.getByText('Um 9 Uhr'));
    await fireEvent.changeText(screen.getByTestId('gap-q2'), 'fahrt');
    await fireEvent.press(screen.getByTestId('exercise-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ q1: 1, q2: 'fahrt' }));
    expect(await screen.findByTestId('exercise-result')).toHaveTextContent(/Score : 1\/2/);
    expect(screen.getByText('Réponse attendue : fährt')).toBeTruthy();
    expect(screen.getByText('Verb fahren: er fährt.')).toBeTruthy();
  });
});

describe('WritingTask', () => {
  const task: ContentItem = { ...reading, id: 'w1', skill: 'schreiben', body: { task: 'Stellen Sie sich vor.', min_words: 40 } };
  it('counts words', () => expect(wordCount('  Ich heiße  Paul. ')).toBe(3));
  it('sends the text for AI correction and renders the feedback', async () => {
    const correct = jest.fn().mockResolvedValue({
      feedback: { corrected_text: 'Ich bin 20 Jahre alt.', errors: [{ type: 'grammar', original: 'Ich habe 20 Jahre', correction: 'Ich bin 20 Jahre alt', explanation: "L'âge se dit avec sein." }], criteria: { task: 2, coherence: 3, vocabulary: 3, grammar: 4 }, overall: 12, tips: ['Écrivez plus.'] },
      ai_score: null, mistakes_added: 1, remaining_today: 19,
    });
    await renderWithProviders(<WritingTask item={task} centreId="c1" correct={correct} />);
    await fireEvent.changeText(screen.getByTestId('writing-input'), 'Ich habe 20 Jahre.');
    expect(screen.getByTestId('writing-count')).toHaveTextContent('4 mots / 40');
    await fireEvent.press(screen.getByTestId('writing-correct'));
    await waitFor(() => expect(correct).toHaveBeenCalledWith({ content_item_id: 'w1', text: 'Ich habe 20 Jahre.', lang: 'fr', centre_id: 'c1' }));
    expect(await screen.findByTestId('writing-feedback')).toHaveTextContent(/Note IA : 12\/20/);
    expect(screen.getByText('Ich habe 20 Jahre → Ich bin 20 Jahre alt')).toBeTruthy();
    expect(screen.getByText('Corrections restantes aujourd\'hui : 19')).toBeTruthy();
  });
});

describe('SpeakingPractice', () => {
  const topic: ContentItem = { ...reading, id: 't1', kind: 'speaking_topic', skill: 'sprechen', body: { situation: 'Erzählen Sie von Ihrer Familie.', target_minutes: 10 } };
  it('runs a typed conversation (no STT in tests), speaks AI turns and shows the summary', async () => {
    const tts = jest.fn();
    const client = {
      start: jest.fn().mockResolvedValue({ session_id: 's1', reply: 'Hallo! Hast du Geschwister?', quota: { free_tier: true, used: 1, limit: 3 } }),
      turn: jest.fn().mockResolvedValue({ reply: 'Super! Wie heißen sie?', correction: { original: 'zwei schwester', correction: 'zwei Schwestern', explanation: 'Pluriel : Schwestern.' }, turns: 3 }),
      finish: jest.fn().mockResolvedValue({ summary: { strengths: ['Réponses claires.'], errors: [], vocabulary: [{ de: 'die Geschwister', translation: 'frères et sœurs' }], score: 72 } }),
    };
    await renderWithProviders(<SpeakingPractice item={topic} centreId={null} client={client} tts={tts} />);
    await fireEvent.press(screen.getByTestId('speaking-start'));
    expect(await screen.findByText('Hallo! Hast du Geschwister?')).toBeTruthy();
    expect(tts).toHaveBeenCalledWith('Hallo! Hast du Geschwister?');
    expect(screen.getByTestId('speaking-quota')).toHaveTextContent('Séance gratuite 1/3 cette semaine');
    await fireEvent.changeText(screen.getByTestId('speaking-input'), 'Ich habe zwei schwester.');
    await fireEvent(screen.getByTestId('speaking-input'), 'submitEditing');
    expect(await screen.findByTestId('bubble-correction')).toHaveTextContent('zwei schwester → zwei Schwestern. Pluriel : Schwestern.');
    expect(client.turn).toHaveBeenCalledWith('s1', 'Ich habe zwei schwester.', 'fr');
    await fireEvent.press(screen.getByTestId('speaking-finish'));
    expect(await screen.findByTestId('speaking-summary')).toHaveTextContent(/Score : 72\/100/);
  });

  it('explains the weekly free quota', async () => {
    const { ApiError } = jest.requireActual('@/lib/functions');
    const client = { start: jest.fn().mockRejectedValue(new ApiError(429, 'quota_exceeded', 'x')), turn: jest.fn(), finish: jest.fn() };
    await renderWithProviders(<SpeakingPractice item={topic} centreId={null} client={client} tts={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('speaking-start'));
    expect(await screen.findByTestId('speaking-error')).toHaveTextContent(/Activez le pass niveau/);
  });
});

describe('buildContent (centre layer)', () => {
  const base = { centreId: 'c1', kind: 'exercise' as const, level: 'A1', title: 'Quiz Kapitel 3', bookRef: 'Leçon 3', text: 'Paul wohnt in Buea.' };
  it('builds an MCQ with a separate answer key', () => {
    const r = buildContent({ ...base, questions: [{ prompt: 'Wo wohnt Paul?', options: ['Douala', '', 'Buea'], answer: 2 }] });
    expect(r).toEqual({
      item: { scope: 'centre', centre_id: 'c1', kind: 'exercise', level: 'A1', language: 'de', title: 'Quiz Kapitel 3', book_ref: 'Leçon 3', skill: 'lesen', body: { text: 'Paul wohnt in Buea.', questions: [{ id: 'q1', type: 'mcq', prompt: 'Wo wohnt Paul?', options: ['Douala', 'Buea'] }] } },
      answers: { q1: 1 },
    });
  });
  it('rejects questions without a valid correct option', () => {
    expect(buildContent({ ...base, questions: [{ prompt: 'Wo?', options: ['Douala', '', ''], answer: 1 }] })).toBe('content.errors.options');
    expect(buildContent({ ...base, title: 'x', questions: [] })).toBe('content.errors.title');
  });
});
