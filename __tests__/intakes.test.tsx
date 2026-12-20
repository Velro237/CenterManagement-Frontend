import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { changeLanguage, t as i18nT } from 'i18next';
import React from 'react';

import { defaultChoice, seatsText, startsIn, WAITLIST, type Batch, type IntakeBoard as Board, type MyIntakes } from '@/api/intakes';
import { IntakeBoard } from '@/features/intakes/IntakeBoard';
import { NextIntakeCard } from '@/features/intakes/NextIntakeCard';
import { PromotionPanel } from '@/features/intakes/PromotionPanel';
import { errorText } from '@/lib/errors';
import { renderWithProviders } from './test-utils';

const mockBoard = jest.fn();
const mockRegister = jest.fn();
const mockMy = jest.fn();
const mockRequest = jest.fn();
const mockCancel = jest.fn();
const mockStudents = jest.fn();
const mockPush = jest.fn();
const mockCands = jest.fn();
const mockPromote = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: { push: (...a: unknown[]) => mockPush(...a) }, Stack: { Screen: () => null }, useFocusEffect: () => undefined }));
jest.mock('@/api/intakes', () => ({
  ...jest.requireActual('@/api/intakes'),
  upcomingIntakes: (...a: unknown[]) => mockBoard(...a),
  intakeRegister: (...a: unknown[]) => mockRegister(...a),
  myIntakes: (...a: unknown[]) => mockMy(...a),
  requestIntake: (...a: unknown[]) => mockRequest(...a),
  cancelIntakeRequest: (...a: unknown[]) => mockCancel(...a),
  promotionCandidates: (...a: unknown[]) => mockCands(...a),
  promoteToNext: (...a: unknown[]) => mockPromote(...a),
}));
jest.mock('@/api/students', () => ({ listStudents: (...a: unknown[]) => mockStudents(...a), createStudent: jest.fn() }));

const batch = (over: Partial<Batch> = {}): Batch => ({
  id: 'b1', name: 'Rentrée février (08h)', intake_label: 'Rentrée février', level_id: 'l1', start_date: '2027-02-01', end_date: '2027-04-25',
  days_to_start: 44, schedule: [], slot: '08h', room: null, teacher: null, capacity: 2, enrolled: 2, free: 0, waiting: 1,
  registration: 'open', state: 'full', ...over,
});
const board = (over: Partial<Board> = {}): Board => ({
  today: '2026-12-19',
  can_plan: false,
  levels: [
    { level_id: 'l1', label: 'A1', name: 'Niveau A1', language: 'de', duration_weeks: 12, next_start: '2027-02-01', running: 1, waiting: 1, waiting_any_batch: 1, suggested_start: '2027-05-03', batches: [batch()] },
    { level_id: 'l2', label: 'B1', name: 'Niveau B1', language: 'de', duration_weeks: 12, next_start: null, running: 6, waiting: 0, waiting_any_batch: 0, suggested_start: '2027-01-18', batches: [] },
  ],
  waitlist: [
    { id: 'w1', level_id: 'l1', level: 'A1', class_id: null, class_name: null, class_start: null, student_id: null, name: 'Brice Atangana', phone: '+237690001201', prospect: true, source: 'desk', note: null, created_at: '2026-12-13', position: 1 },
  ],
  totals: { batches: 1, starting_14d: 0, seats_free: 0, enrolled: 2, waiting: 1 },
  ...over,
});

describe('intake helpers', () => {
  beforeAll(() => changeLanguage('de'));
  it('shows seats and start in words', () => {
    expect(seatsText(i18nT, { enrolled: 12, capacity: 20, free: 8 })).toBe('12 / 20 · 8 Plätze frei');
    expect(seatsText(i18nT, { enrolled: 3, capacity: null, free: null })).toBe('3 angemeldet');
    expect(startsIn(i18nT, 1)).toBe('beginnt morgen');
    expect(startsIn(i18nT, 44)).toBe('in 44 Tagen');
  });
  it('translates intake errors', () => {
    expect(errorText(i18nT, new Error('batch is full'))).toBe('Diese Rentrée ist voll.');
    expect(errorText(i18nT, new Error('capacity below enrolled students (12)'))).toMatch(/Kapazität/);
  });
});

describe('IntakeBoard', () => {
  beforeAll(() => changeLanguage('de'));
  beforeEach(() => {
    jest.clearAllMocks();
    mockCands.mockResolvedValue([]);
  });

  it('front desk: next start per level, no planning, waiting list', async () => {
    mockBoard.mockResolvedValue(board());
    await renderWithProviders(<IntakeBoard centreId="c1" />);
    expect(await screen.findByTestId('intake-next-A1')).toHaveTextContent('Nächster Start: 01/02/2027');
    expect(screen.getByTestId('intake-next-B1')).toHaveTextContent('Kein Start geplant');
    expect(screen.getByTestId('intake-owner-hint')).toBeTruthy();
    expect(screen.queryByTestId('intake-plan-A1')).toBeNull();
    expect(screen.queryByTestId('intake-capacity-b1')).toBeNull();
    expect(screen.getByTestId('intake-seats-b1')).toHaveTextContent('2 / 2 · 0 Plätze frei · 1 wartet');
    expect(screen.getByTestId('intake-register-b1')).toHaveTextContent(/Auf Warteliste/);
    expect(screen.getByTestId('intake-wait-w1')).toBeTruthy();
  });

  it('owner plans the next intake with the suggested start', async () => {
    mockBoard.mockResolvedValue(board({ can_plan: true }));
    await renderWithProviders(<IntakeBoard centreId="c1" />);
    await fireEvent.press(await screen.findByTestId('intake-plan-B1'));
    expect(mockPush).toHaveBeenCalledWith('/class/new?intake=1&level=l2&start=2027-01-18');
    expect(screen.getByTestId('intake-capacity-b1')).toBeTruthy();
  });

  it('registering into a full batch reports the waiting list position', async () => {
    mockBoard.mockResolvedValue(board());
    mockStudents.mockResolvedValue([{ centre_id: 'c1', student_id: 's9', full_name: 'Aline Ngo', phone: null, email: null, date_of_birth: null, student_number: null, classes: null }]);
    mockRegister.mockResolvedValue({ waitlisted: true, request_id: 'r1', position: 2, reason: 'full' });
    await renderWithProviders(<IntakeBoard centreId="c1" />);
    await fireEvent.press(await screen.findByTestId('intake-register-b1'));
    await fireEvent.changeText(screen.getByTestId('intake-student-search'), 'Aline');
    await fireEvent.press(await screen.findByTestId('intake-student-s9'));
    await fireEvent.press(screen.getByTestId('intake-register-confirm'));
    await waitFor(() => expect(mockRegister).toHaveBeenCalledWith('b1', 's9'));
    expect(await screen.findByText('Voll: auf der Warteliste (Platz 2).')).toBeTruthy();
  });
});

describe('NextIntakeCard', () => {
  beforeAll(() => changeLanguage('de'));
  beforeEach(() => jest.clearAllMocks());
  const my = (over: Partial<MyIntakes> = {}): MyIntakes => ({
    today: '2026-12-19',
    next_level: { id: 'l2', label: 'A2', name: 'Niveau A2' },
    batches: [{ id: 'b2', name: 'Rentrée février (08h)', intake_label: null, start_date: '2027-02-01', end_date: '2027-04-25', days_to_start: 44, schedule: [], slot: '08h', room: null, teacher: null, state: 'open', enrolled: false, requested: false }],
    other_levels: [{ level_id: 'l1', label: 'A1', next_start: '2027-02-01' }],
    requests: [],
    ...over,
  });

  it('student asks for a seat in the next level', async () => {
    mockMy.mockResolvedValue(my());
    mockRequest.mockResolvedValue({ id: 'q1' });
    await renderWithProviders(<NextIntakeCard centreId="c1" />);
    expect(await screen.findByText('Dein nächstes Niveau: A2')).toBeTruthy();
    expect(screen.getByTestId('next-intake-others')).toHaveTextContent(/A1 01\/02\/2027/);
    await fireEvent.press(screen.getByTestId('next-intake-request-b2'));
    await waitFor(() => expect(mockRequest).toHaveBeenCalledWith('b2', undefined));
  });

  it('guardian withdraws the child request', async () => {
    mockMy.mockResolvedValue(my({ batches: [{ ...my().batches[0], requested: true }], requests: [{ id: 'q1', level: 'A2', class_id: 'b2', class_name: 'x', start_date: '2027-02-01', status: 'waiting', created_at: '' }] }));
    await renderWithProviders(<NextIntakeCard centreId="c1" studentId="kid" />);
    await fireEvent.press(await screen.findByTestId('next-intake-request-b2'));
    await waitFor(() => expect(mockCancel).toHaveBeenCalledWith('q1'));
    expect(mockMy).toHaveBeenCalledWith('c1', 'kid');
  });

  it('hidden when nothing is planned', async () => {
    mockMy.mockResolvedValue(my({ batches: [], other_levels: [] }));
    await renderWithProviders(<NextIntakeCard centreId="c1" />);
    await waitFor(() => expect(mockMy).toHaveBeenCalled());
    expect(screen.queryByTestId('next-intake-card')).toBeNull();
  });
});

describe('registration and promotion', () => {
  beforeAll(() => changeLanguage('de'));
  beforeEach(() => jest.clearAllMocks());

  it('proposes the next open rentrée, else the waiting list when nothing is planned', () => {
    const run = { ...batch({ id: 'r1', state: 'open' }), weeks_running: 3, sessions_done: 12, sessions_total: 60 };
    expect(defaultChoice({ today: '', upcoming: [batch({ id: 'f', state: 'full' }), batch({ id: 'o', state: 'few' })], running: [], waiting: 0 })).toBe('o');
    expect(defaultChoice({ today: '', upcoming: [], running: [], waiting: 2 })).toBe(WAITLIST);
    expect(defaultChoice({ today: '', upcoming: [], running: [run], waiting: 0 })).toBe('');
  });

  it('desk confirms the move up to the suggested course', async () => {
    mockCands.mockResolvedValue([
      { enrolment_id: 'e1', student_id: 's1', name: 'Aline Ngo', phone: null, class_id: 'k1', class_name: 'A1 Batch 1', level: 'A1', passed_on: '2027-01-28',
        next_level_id: 'l2', next_level: 'A2', waiting: false, suggested: batch({ id: 'b2', name: 'Rentrée février (08h)', capacity: 20, enrolled: 3, free: 17, state: 'open' }) },
    ]);
    mockPromote.mockResolvedValue({ waitlisted: false, enrolment_id: 'n1', batch: batch(), class_id: 'b2', class_name: 'Rentrée février (08h)' });
    const changed = jest.fn();
    await renderWithProviders(<PromotionPanel centreId="c1" onChanged={changed} />);
    expect(await screen.findByTestId('promo-suggested-e1')).toHaveTextContent(/Vorschlag: Rentrée février \(08h\), Start 01\/02\/2027 · 3 \/ 20/);
    await fireEvent.press(screen.getByTestId('promo-go-e1'));
    await waitFor(() => expect(mockPromote).toHaveBeenCalledWith('e1', undefined));
    expect(await screen.findByTestId('promo-msg')).toHaveTextContent('Aline Ngo ist eingeschrieben: Rentrée février (08h).');
    expect(changed).toHaveBeenCalled();
  });
});
