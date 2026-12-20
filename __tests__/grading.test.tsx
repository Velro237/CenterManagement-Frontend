import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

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

describe('module flags', () => {
  it('flags modules under 60 %', () => {
    expect(lowModules({ lesen: 20, horen: 14, schreiben: 15, sprechen: null }, 25)).toEqual(['horen']);
    expect(lowModules({ lesen: 55, horen: 78, schreiben: 72, sprechen: 81 }, 100)).toEqual(['lesen']);
  });

  it('ExamResultsEditor shows a <60% flag while typing and saves complete rows only', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(<ExamResultsEditor students={[{ id: 'a', full_name: 'Amina' }, { id: 'b', full_name: 'Boris' }]} initial={{}} maxPerModule={25} onSave={onSave} />);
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
      <ExamResultsEditor students={[{ id: 'a', full_name: 'Amina' }]} initial={{}} maxPerModule={105} format="telc" moduleMax={{ lesen: 105, horen: 75, schreiben: 45, sprechen: 75 }} onSave={onSave} />,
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
