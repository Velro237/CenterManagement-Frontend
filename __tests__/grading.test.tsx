import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { retakeCandidates, retakeModules, type ExamStudent } from '@/api/centreExams';
import { formatModuleMax, formatPass, incompleteRows, lowModules } from '@/api/teacher';
import { ExamResultsEditor } from '@/features/teacher/ExamResultsEditor';
import { GradingPanel } from '@/features/teacher/GradingPanel';
import { renderWithProviders } from './test-utils';

describe('GradingPanel', () => {
  it('lets the teacher adopt the AI score and save with feedback', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(<GradingPanel maxScore={20} aiScore={14} initialScore={null} initialFeedback={null} onSave={onSave} />);
    await fireEvent.press(screen.getByTestId('use-ai-score'));
    await fireEvent.changeText(screen.getByTestId('grade-feedback'), 'Bien, attention aux articles.');
    await fireEvent.press(screen.getByTestId('grade-save'));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(14, 'Bien, attention aux articles.'));
    expect(await screen.findByTestId('grade-saved')).toBeTruthy();
  });

  it('rejects a score above the maximum', async () => {
    const onSave = jest.fn();
    await renderWithProviders(<GradingPanel maxScore={20} aiScore={null} initialScore={null} initialFeedback={null} onSave={onSave} />);
    await fireEvent.changeText(screen.getByTestId('grade-score'), '25');
    await fireEvent.press(screen.getByTestId('grade-save'));
    expect(onSave).not.toHaveBeenCalled();
  });
});

const student = (id: string, full_name: string, more: Partial<ExamStudent> = {}): ExamStudent => ({
  student_id: id, full_name, enrolment_status: 'active', modules: ['lesen', 'horen', 'schreiben', 'sprechen'], attempt: 1, scores: null, has_result: false,
  passed: null, carried: [], failed_modules: [], next: null, next_exam_id: null, ...more,
});
const max25 = { lesen: 25, horen: 25, schreiben: 25, sprechen: 25 };

describe('module flags', () => {
  it('flags modules under 60 %', () => {
    expect(lowModules({ lesen: 20, horen: 14, schreiben: 15, sprechen: null }, 25)).toEqual(['horen']);
    expect(lowModules({ lesen: 55, horen: 78, schreiben: 72, sprechen: 81 }, 100)).toEqual(['lesen']);
  });

  it('ExamResultsEditor shows a <60% flag while typing and saves complete rows only', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(<ExamResultsEditor students={[student('a', 'Amina'), student('b', 'Boris')]} moduleMax={max25} moduleMin={60} onSave={onSave} />);
    await fireEvent.changeText(screen.getByTestId('exam-a-lesen'), '20');
    await fireEvent.changeText(screen.getByTestId('exam-a-schreiben'), '12');
    expect(screen.getByTestId('exam-incomplete')).toHaveTextContent(/Amina/);
    expect(screen.getByTestId('exam-missing-a')).toBeTruthy();
    expect(screen.getByTestId('exam-save')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('exam-a-horen'), '18');
    await fireEvent.changeText(screen.getByTestId('exam-a-sprechen'), '30');
    expect(screen.getByTestId('exam-invalid')).toHaveTextContent(/Amina.*30.*0 – 25/);
    expect(screen.getByTestId('exam-save')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('exam-a-sprechen'), '19,5');
    expect(screen.getByTestId('exam-flag-a')).toHaveTextContent(/Schreiben/);
    await fireEvent.press(screen.getByTestId('exam-save'));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith([{ student_id: 'a', lesen: 20, horen: 18, schreiben: 12, sprechen: 19.5 }]));
  });

  it('ExamResultsEditor uses the maximum of each module (telc)', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(
      <ExamResultsEditor students={[student('a', 'Amina')]} format="telc" moduleMax={{ lesen: 105, horen: 75, schreiben: 45, sprechen: 75 }} onSave={onSave} />,
    );
    expect(screen.getByTestId('exam-head-lesen')).toHaveTextContent(/Sprachbausteine.*105/);
    await fireEvent.changeText(screen.getByTestId('exam-a-lesen'), '90');
    await fireEvent.changeText(screen.getByTestId('exam-a-horen'), '60');
    await fireEvent.changeText(screen.getByTestId('exam-a-schreiben'), '50');
    await fireEvent.changeText(screen.getByTestId('exam-a-sprechen'), '60');
    expect(screen.getByTestId('exam-invalid')).toHaveTextContent(/Schreiben/);
    expect(screen.getByTestId('exam-save')).toBeDisabled();
  });
});

describe('retakes', () => {
  const failed = student('a', 'Amina', { attempt: 2, modules: ['schreiben'], scores: { lesen: 20, horen: 18, sprechen: 19 } });

  it('asks only for the open module and shows the points carried over', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(<ExamResultsEditor students={[failed]} moduleMax={max25} moduleMin={60} onSave={onSave} />);
    expect(screen.queryByTestId('exam-a-lesen')).toBeNull();
    expect(screen.getByTestId('exam-carried-a-lesen')).toHaveTextContent(/20/);
    await fireEvent.changeText(screen.getByTestId('exam-a-schreiben'), '16');
    await fireEvent.press(screen.getByTestId('exam-save'));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith([{ student_id: 'a', schreiben: 16 }]));
  });

  it('shows results without entry when the right is missing, and closes a result with a later attempt', async () => {
    const done = student('b', 'Boris', { scores: { lesen: 20, horen: 20, schreiben: 5, sprechen: 20 }, has_result: true, passed: false, failed_modules: ['schreiben'], next: 'planned' });
    const view = await renderWithProviders(<ExamResultsEditor readOnly students={[failed]} moduleMax={max25} onSave={jest.fn()} />);
    expect(screen.queryByTestId('exam-save')).toBeNull();
    expect(screen.getByTestId('exam-a-schreiben')).toBeDisabled();
    await view.unmount();
    await renderWithProviders(<ExamResultsEditor students={[done]} moduleMax={max25} onSave={jest.fn()} />);
    expect(screen.getByTestId('exam-b-schreiben')).toBeDisabled();
  });

  it('offers a retake to failed and absent students with the right modules', () => {
    const f = student('a', 'A', { next: 'retake', failed_modules: ['horen'] });
    const m = student('b', 'B', { next: 'missed' });
    expect(retakeCandidates([f, m, student('c', 'C', { next: 'no_retake_left' })]).map((s) => s.student_id)).toEqual(['a', 'b']);
    const all = ['lesen', 'horen', 'schreiben', 'sprechen'] as const;
    expect(retakeModules(f, 'failed_modules', all)).toEqual(['horen']);
    expect(retakeModules(f, 'whole_exam', all)).toHaveLength(4);
    expect(retakeModules(m, 'failed_modules', all)).toHaveLength(4);
  });
});

describe('exam formats', () => {
  it('mirrors the server pass rule', () => {
    const rule = { pass_mark: 60, module_min: 60 };
    expect(formatModuleMax('goethe', 60)).toEqual({ lesen: 60, horen: 60, schreiben: 60, sprechen: 60 });
    expect(formatPass('goethe', rule, formatModuleMax('goethe', 60), { lesen: 54, horen: 30, schreiben: 40, sprechen: 40 })).toBe(false);
    expect(formatPass('goethe', rule, formatModuleMax('goethe', 60), { lesen: 54, horen: 36, schreiben: 40, sprechen: 40 })).toBe(true);
    expect(formatPass('goethe', rule, formatModuleMax('goethe', 60), { lesen: 54, horen: null, schreiben: 40, sprechen: 40 })).toBeNull();
    const telc = formatModuleMax('telc', 60);
    expect(formatPass('telc', rule, telc, { lesen: 63, horen: 45, schreiben: 27, sprechen: 45 })).toBe(true);
    expect(formatPass('telc', rule, telc, { lesen: 105, horen: 75, schreiben: 45, sprechen: 40 })).toBe(false);
    expect(incompleteRows([{ student_id: 'a', lesen: 1, horen: null, schreiben: null, sprechen: null }, { student_id: 'b', lesen: null, horen: null, schreiben: null, sprechen: null }])).toEqual(['a']);
  });
});
