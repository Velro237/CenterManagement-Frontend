import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { lowModules } from '@/api/teacher';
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

  it('ExamResultsEditor shows a <60% flag while typing and saves rows', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(<ExamResultsEditor students={[{ id: 'a', full_name: 'Amina' }]} initial={{}} maxPerModule={25} onSave={onSave} />);
    await fireEvent.changeText(screen.getByTestId('exam-a-lesen'), '20');
    await fireEvent.changeText(screen.getByTestId('exam-a-schreiben'), '12');
    expect(screen.getByTestId('exam-flag-a')).toHaveTextContent(/Schreiben/);
    await fireEvent.press(screen.getByTestId('exam-save'));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith([{ student_id: 'a', lesen: 20, horen: null, schreiben: 12, sprechen: null }]));
  });
});
