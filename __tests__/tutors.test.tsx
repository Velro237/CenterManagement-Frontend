import { screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { wrongLabel } from '@/api/tutors';
import { PracticeBriefCard } from '@/features/tutors/PracticeBriefCard';
import { TutorHome } from '@/features/tutors/TutorHome';
import { tabsForRole } from '@/navigation/roles';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, Stack: { Screen: () => null }, useLocalSearchParams: () => ({}) }));
jest.mock('@/auth/AuthProvider', () => ({
  useActive: () => ({ centreId: 'c1', role: 'tutor', profileId: 'p1' }),
  useAuth: () => ({ profile: { full_name: 'Tina Tutor' } }),
}));
jest.mock('@/api/tutors', () => ({
  ...jest.requireActual('@/api/tutors'),
  tutorHome: jest.fn(async () => ({
    classes: [{ id: 'k1', name: 'A1 Batch 1', level: 'A1', teacher: 'Prof. Démo', students: 20 }],
    sessions: [
      { id: 's-old', class_id: 'k1', class_name: 'A1 Batch 1', date: '2000-01-01', start_time: '10:00:00', end_time: '11:30:00', topic: null, status: 'held', mine: true, marked: false },
      { id: 's-next', class_id: 'k1', class_name: 'A1 Batch 1', date: '2999-01-01', start_time: '10:00:00', end_time: '11:30:00', topic: 'Oral', status: 'scheduled', mine: true, marked: false },
    ],
  })),
}));

describe('tutors', () => {
  it('tutor sees home and more only (no finance)', () => {
    expect(tabsForRole('tutor')).toEqual(['home', 'more']);
  });
  it('labels wrong questions and weak topics', () => {
    expect(wrongLabel({ question: 'Dativ nach mit', wrong: 4 })).toBe('Dativ nach mit (4×)');
    expect(wrongLabel({ topic: 'horen', average_pct: 41.5 })).toBe('horen (41.5 %)');
  });
  it('brief shows who did it, average, top mistakes and students below the threshold', async () => {
    await renderWithProviders(
      <PracticeBriefCard
        brief={{
          source: 'assignment',
          title: "Devoir d'hier",
          total: 12,
          done: 8,
          average_pct: 61.3,
          top_wrong: [{ question: 'Dativ nach mit', wrong: 4 }],
          below: [{ student: 'Kelly Démo', pct: 30 }],
          missing: ['Paul Démo'],
          threshold: 50,
        }}
      />,
    );
    expect(screen.getByTestId('brief-done')).toHaveTextContent(/8 sur 12/);
    expect(screen.getByTestId('brief-wrong')).toHaveTextContent(/Dativ nach mit \(4×\)/);
    expect(screen.getByTestId('brief-below')).toHaveTextContent(/Kelly Démo \(30 %\)/);
  });
  it('home lists unmarked and next practice sessions', async () => {
    await renderWithProviders(<TutorHome />);
    await waitFor(() => expect(screen.getByTestId('practice-s-next')).toBeTruthy());
    expect(screen.getByTestId('practice-s-old')).toBeTruthy();
    expect(screen.getByTestId('tutor-class-k1')).toBeTruthy();
  });
});
