import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import * as studentApi from '@/api/student';
import { makeQueue, OfflineContext } from '@/lib/offline';
import { LevelPass } from '@/features/student/LevelPass';
import { StudentAssignment } from '@/features/student/StudentAssignment';
import { PassCard } from '@/features/student/StudentHome';
import { renderWithProviders } from './test-utils';

jest.mock('expo-audio', () => ({
  RecordingPresets: { HIGH_QUALITY: {} },
  requestRecordingPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  setAudioModeAsync: jest.fn(),
  useAudioRecorder: () => ({ prepareToRecordAsync: jest.fn(), record: jest.fn(), stop: jest.fn(), uri: 'file://voice.m4a' }),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }, Stack: { Screen: () => null }, useFocusEffect: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/upload', () => ({ uploadFile: jest.fn().mockResolvedValue('c1/p1/x.m4a') }));
jest.mock('@/auth/AuthProvider', () => ({ useActive: () => ({ centreId: 'c1', profileId: 'p1', role: 'student' }), useAuth: () => ({ profile: { full_name: 'Amina' } }), useModule: () => true }));
jest.mock('@/api/teacher', () => ({
  getAssignment: jest.fn().mockResolvedValue({ id: 'a1', title: 'Lettre à un ami', instructions: 'Écrivez 80 mots.', max_score: 20, due_at: null, class: { name: 'A1 Matin' } }),
}));
jest.mock('@/api/student', () => ({
  ...jest.requireActual('@/api/student'),
  getLevel: jest.fn(),
  startLevelPass: jest.fn(),
  waitForPass: jest.fn(),
  getMySubmission: jest.fn(),
  saveSubmission: jest.fn(),
}));

const api = studentApi as jest.Mocked<typeof studentApi>;

const home = (passes: studentApi.StudentHomeData['passes']): studentApi.StudentHomeData => ({
  enrolments: [{ id: 'e1', class_id: 'k1', name: 'A1 Matin', room: null, schedule: [], start_date: '2026-11-01', end_date: '2027-01-28', level_id: 'l1', level: 'A1', price_app_pass: 2500, teacher: null }],
  next_sessions: [],
  announcements: [],
  balance: null,
  attendance: { total: 0, present: 0, rate: null },
  grades: [],
  assignments: [],
  passes,
  unread_notifications: 0,
  target_exam: null,
});

describe('PassCard', () => {
  it('offers the pass with its XAF price when none is active', async () => {
    await renderWithProviders(<PassCard data={home([])} />);
    expect(screen.getByTestId('pass-buy')).toHaveTextContent(/Activer – 2 500 FCFA/);
  });
  it('shows the expiry date when the pass is active', async () => {
    await renderWithProviders(<PassCard data={home([{ id: 'p', level_id: 'l1', status: 'active', expires_at: '2027-01-29', level: 'A1' }])} />);
    expect(screen.queryByTestId('pass-buy')).toBeNull();
    expect(screen.getByText(/Actif jusqu'au 29-01-2027/)).toBeTruthy();
  });
});

describe('LevelPass', () => {
  beforeEach(() => {
    api.getLevel.mockResolvedValue({ id: 'l1', code: 'A1', name: 'A1', price_app_pass: 2500 });
  });

  it('pays with the mock provider and shows the activated pass', async () => {
    api.startLevelPass.mockResolvedValue({ app_pass_id: 'ap', payment_id: 'pay', amount: 2500, currency: 'XAF', provider: 'mock', status: 'pending' });
    api.waitForPass.mockResolvedValue({ status: 'paid', amount: 2500, app_pass: { id: 'ap', status: 'active', expires_at: '2027-01-29', level_id: 'l1' } });
    await renderWithProviders(<LevelPass levelId="l1" />);
    expect(await screen.findByTestId('pass-pay')).toHaveTextContent(/Payer 2 500 FCFA/);
    await fireEvent.changeText(screen.getByTestId('pass-phone'), '6 90 00 00 03');
    await fireEvent.press(screen.getByTestId('pass-pay'));
    expect(await screen.findByTestId('pass-success')).toBeTruthy();
    expect(api.startLevelPass).toHaveBeenCalledWith('l1', '+237690000003');
  });

  it('rejects an invalid phone number before calling the provider', async () => {
    api.startLevelPass.mockClear();
    await renderWithProviders(<LevelPass levelId="l1" />);
    await fireEvent.changeText(await screen.findByTestId('pass-phone'), '1234');
    await fireEvent.press(screen.getByTestId('pass-pay'));
    expect(await screen.findByTestId('pass-error')).toHaveTextContent('Numéro camerounais invalide');
    expect(api.startLevelPass).not.toHaveBeenCalled();
  });

  it('shows a retry option when the payment fails', async () => {
    api.startLevelPass.mockResolvedValue({ app_pass_id: 'ap', payment_id: 'pay', amount: 2500, currency: 'XAF', provider: 'mock', status: 'pending' });
    api.waitForPass.mockResolvedValue({ status: 'failed', amount: 2500, app_pass: null });
    await renderWithProviders(<LevelPass levelId="l1" />);
    await fireEvent.press(await screen.findByTestId('pass-pay'));
    expect(await screen.findByTestId('pass-failed')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('pass-retry'));
    expect(await screen.findByTestId('pass-pay')).toBeTruthy();
  });
});

describe('StudentAssignment', () => {
  beforeEach(() => {
    api.getMySubmission.mockResolvedValue(null);
    api.saveSubmission.mockReset().mockResolvedValue({ id: 's1' });
  });

  it('refuses an empty submission', async () => {
    await renderWithProviders(<OfflineContext.Provider value={makeQueue('test-student')}><StudentAssignment id="a1" /></OfflineContext.Provider>);
    await fireEvent.press(await screen.findByTestId('submission-submit'));
    expect(await screen.findByTestId('submission-error')).toHaveTextContent(/Écrivez une réponse/);
    expect(api.saveSubmission).not.toHaveBeenCalled();
  });

  it('submits a text answer with a recorded audio', async () => {
    const { uploadFile } = jest.requireMock('@/lib/upload');
    await renderWithProviders(<OfflineContext.Provider value={makeQueue('test-student')}><StudentAssignment id="a1" /></OfflineContext.Provider>);
    expect(await screen.findByText('Écrivez 80 mots.')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('submission-text'), 'Lieber Paul, ich wohne in Yaoundé.');
    await fireEvent.press(screen.getByTestId('audio-record'));
    await fireEvent.press(await screen.findByTestId('audio-stop'));
    expect(await screen.findByTestId('submission-audio-ready')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('submission-submit'));
    await waitFor(() =>
      expect(api.saveSubmission).toHaveBeenCalledWith({
        id: undefined,
        assignment_id: 'a1',
        student_id: 'p1',
        text: 'Lieber Paul, ich wohne in Yaoundé.',
        files: [],
        audio_path: 'c1/p1/x.m4a',
      }),
    );
    expect(uploadFile).toHaveBeenCalledWith('submissions', 'c1/p1', expect.objectContaining({ mimeType: 'audio/mp4' }));
    expect(await screen.findByTestId('submission-success')).toBeTruthy();
  });
});
