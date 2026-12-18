import { screen } from '@testing-library/react-native';
import React from 'react';

import { nextActions, planValid, scoreRows, weightSum, type PlanItem } from '@/api/assessments';
import { AssessmentsSection } from '@/features/assessments/AssessmentsSection';
import { MyAssessmentsCard } from '@/features/assessments/MyAssessmentsCard';
import { notificationTarget, notificationText } from '@/features/common/notificationText';
import i18n from '@/i18n';
import { renderWithProviders } from './test-utils';

let mockOn = true;
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: () => undefined }));
jest.mock('@/auth/AuthProvider', () => ({ useActive: () => ({ centreId: 'c1' }), useModule: () => mockOn }));
jest.mock('@/api/assessments', () => ({
  ...jest.requireActual('@/api/assessments'),
  myAssessments: jest.fn(async () => [
    {
      class_id: 'k1',
      class_name: 'A1 Batch 1',
      pass_mark: 60,
      running_pct: 42.5,
      total_pct: null,
      at_risk: true,
      result: null,
      items: [
        { id: 'a1', kind: 'mini_test', label: 'Test hebdo 1', date: '2000-01-01', weight: 20, status: 'graded', pct: 40 },
        { id: 'a2', kind: 'final', label: 'Examen final', date: '2999-01-27', weight: 50, status: 'scheduled', pct: null },
      ],
    },
  ]),
  classAssessments: jest.fn(async () => ({ enabled: false })),
}));

const item = (kind: PlanItem['kind'], weight: number): PlanItem => ({ kind, label: kind, trigger: 'after', after_lesson: 1, weight, modules: [], max_score: 20, mode: 'paper' });

describe('assessment plan', () => {
  beforeEach(() => {
    mockOn = true;
  });
  it('weights must reach 100, one final at most, no plan is valid', () => {
    expect(weightSum([item('mini_test', 20), item('mid', 30), item('final', 50)])).toBe(100);
    expect(planValid([item('mid', 30), item('final', 50)])).toBe(false);
    expect(planValid([item('final', 50), item('final', 50)])).toBe(false);
    expect(planValid([])).toBe(true);
  });
  it('desk actions follow the result and the retake rule', () => {
    expect(nextActions({ result: 'passed', decision: 'pending', retakes: 0 }, 'retake_or_repeat', 1)).toEqual(['promote']);
    expect(nextActions({ result: 'failed', decision: 'pending', retakes: 0 }, 'retake_or_repeat', 1)).toEqual(['retake', 'repeat']);
    expect(nextActions({ result: 'failed', decision: 'pending', retakes: 1 }, 'retake_or_repeat', 1)).toEqual(['repeat']);
    expect(nextActions({ result: 'failed', decision: 'pending', retakes: 0 }, 'retake', 1)).toEqual(['retake']);
    expect(nextActions({ result: 'passed', decision: 'promoted', retakes: 0 }, 'retake', 1)).toEqual([]);
    expect(nextActions({ result: null, decision: 'pending', retakes: 0 }, 'retake', 1)).toEqual([]);
  });
  it('score rows: per module or total, comma decimals, empty fields skipped', () => {
    expect(scoreRows(['lesen', 'horen'], { s1: { lesen: '20,5', horen: '' } })).toEqual([{ student_id: 's1', module: 'lesen', score: 20.5 }]);
    expect(scoreRows([], { s1: { total: '15' }, s2: { total: 'x' } })).toEqual([{ student_id: 's1', score: 15 }]);
  });
  it('student card shows the risk hint and the next date', async () => {
    await renderWithProviders(<MyAssessmentsCard />);
    expect(await screen.findByTestId('my-assess-k1')).toHaveTextContent(/Examen final/);
    expect(screen.getByTestId('my-assess-risk')).toBeTruthy();
    expect(screen.getByTestId('my-assess-k1')).not.toHaveTextContent(/Test hebdo 1/);
  });
  it('module off: no card, no class section', async () => {
    mockOn = false;
    await renderWithProviders(<MyAssessmentsCard />);
    expect(screen.queryByTestId('my-assess-k1')).toBeNull();
    await renderWithProviders(<AssessmentsSection classId="k1" canManage />);
    expect(screen.queryByTestId('assess-generate')).toBeNull();
  });
  it('notifications: result text and the desk opens the results', () => {
    expect(notificationText(i18n.t, 'assessment_result', { class_name: 'A1', passed: true, pct: 72 })).toMatch(/Réussi \(72 %\)/);
    expect(notificationTarget('promotion_pending', 'c1', { class_id: 'k1' })).toBe('/class-results/k1');
  });
});
