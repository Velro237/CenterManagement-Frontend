import { fireEvent, screen } from '@testing-library/react-native';
import React from 'react';

import { pendingSignup, registerArgs, type SignupOptions } from '@/api/learner';
import { tabsForRole } from '@/navigation/roles';
import { LearnerProfileForm, learnerFormError } from '@/features/learner/LearnerProfileForm';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const options: SignupOptions = {
  goals: ['studies', 'work', 'training', 'family', 'exam', 'travel', 'personal', 'other'],
  languages: [
    {
      code: 'de', names: { fr: 'Allemand', en: 'German', de: 'Deutsch' }, native_name: 'Deutsch', scheme: 'cefr',
      levels: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((k) => ({ key: k, label: k, cefr: k, has_content: true })),
      providers: [{ code: 'goethe', name: 'Goethe-Institut' }, { code: 'telc', name: 'telc' }],
    },
    {
      code: 'en', names: { fr: 'Anglais', en: 'English', de: 'Englisch' }, native_name: 'English', scheme: 'cefr',
      levels: ['A1', 'B1'].map((k) => ({ key: k, label: k, cefr: k, has_content: k === 'A1' })),
      providers: [{ code: 'ielts', name: 'IELTS' }],
    },
  ],
};

describe('learner registration data', () => {
  it('checks the typed data', () => {
    expect(learnerFormError({ full_name: '', language: 'de', level_key: 'B2', goal: 'work' }, true)).toBe('solo.err_name');
    expect(learnerFormError({ full_name: 'A', language: 'de', level_key: 'B2', goal: 'work' }, true)).toBe('solo.err_contact');
    expect(learnerFormError({ full_name: 'A', phone: '690000000', language: 'de', level_key: '', goal: 'work' }, true)).toBe('solo.err_level');
    expect(learnerFormError({ language: 'de', level_key: 'B2', goal: 'work', certificates: [{ language: 'de', level_key: '' }] }, false)).toBe('solo.err_cert');
    expect(learnerFormError({ language: 'de', level_key: 'B2', goal: 'work', certificates: [{ language: 'de', level_key: 'B1', year: 1900 }] }, false)).toBe('solo.err_cert_year');
    expect(learnerFormError({ language: 'de', level_key: 'B2', goal: 'work', certificates: [] }, false)).toBeNull();
  });

  it('builds the RPC arguments and reads a pending sign-up', () => {
    const args = registerArgs({ full_name: ' Aïcha ', phone: ' ', language: 'de', level_key: 'B2', goal: 'studies', certificates: [{ language: 'de', provider: 'goethe', level_key: 'B1', year: 2025 }] });
    expect(args).toMatchObject({ p_full_name: 'Aïcha', p_phone: undefined, p_language: 'de', p_level_key: 'B2', p_goal: 'studies' });
    expect(args.p_certificates).toEqual([{ language: 'de', provider: 'goethe', level_key: 'B1', year: 2025 }]);
    expect(pendingSignup({ learner_signup: { full_name: 'A', language: 'de', level_key: 'B2', goal: 'work' } })).toMatchObject({ level_key: 'B2', certificates: [] });
    expect(pendingSignup({ learner_signup: { full_name: 'A' } })).toBeNull();
    expect(pendingSignup(null)).toBeNull();
  });

  it('online learners get home, learn, exercises, exams and more', () => {
    expect(tabsForRole('student', ['materials_pack', 'student_app'])).toEqual(['home', 'learn', 'exercises', 'exams', 'more']);
  });
});

describe('LearnerProfileForm', () => {
  it('asks language, level, goal and certificates and submits them', async () => {
    const onSubmit = jest.fn();
    await renderWithProviders(<LearnerProfileForm options={options} submitLabel="OK" onSubmit={onSubmit} />);
    await fireEvent.changeText(screen.getByTestId('learner-name'), 'Aïcha Online');
    await fireEvent.changeText(screen.getByTestId('learner-phone'), '690009002');
    // level choice appears after the language
    expect(screen.queryByTestId('learner-level-B2')).toBeNull();
    await fireEvent.press(screen.getByTestId('learner-lang-de'));
    await fireEvent.press(screen.getByTestId('learner-level-B2'));
    await fireEvent.press(screen.getByTestId('learner-goal-studies'));
    await fireEvent.press(screen.getByTestId('learner-certs-yes'));
    await fireEvent.press(screen.getByTestId('learner-cert-0-level-B1'));
    await fireEvent.press(screen.getByTestId('learner-cert-0-provider-goethe'));
    await fireEvent.changeText(screen.getByTestId('learner-cert-0-year'), '2025');
    await fireEvent.press(screen.getByTestId('learner-submit'));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      full_name: 'Aïcha Online', phone: '690009002', language: 'de', level_key: 'B2', goal: 'studies',
      certificates: [{ language: 'de', level_key: 'B1', provider: 'goethe', year: 2025 }],
    }));
  });

  it('refuses to submit without a level', async () => {
    const onSubmit = jest.fn();
    await renderWithProviders(<LearnerProfileForm options={options} askContact={false} submitLabel="OK" onSubmit={onSubmit} />);
    await fireEvent.press(screen.getByTestId('learner-lang-en'));
    await fireEvent.press(screen.getByTestId('learner-goal-work'));
    await fireEvent.press(screen.getByTestId('learner-submit'));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId('learner-check')).toBeTruthy();
  });
});
