import { screen, waitFor } from '@testing-library/react-native';
import { changeLanguage, t as i18nT } from 'i18next';
import React from 'react';

import {
  type CaseFile,
  caseError,
  checklistProgress,
  checklistText,
  instalmentsText,
  localDateTime,
  parseChecklist,
  parseInstalments,
  planError,
  stageLabel,
} from '@/api/cases';
import CaseScreen from '@/app/case/[id]';
import { notificationTarget, notificationText } from '@/features/common/notificationText';
import { renderWithProviders } from './test-utils';

let mockCase: CaseFile;
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ useFocusEffect: jest.fn(), router: { push: jest.fn() }, Stack: { Screen: () => null }, useLocalSearchParams: () => ({ id: 'f1' }) }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('@/lib/upload', () => ({ uploadFile: jest.fn() }));
jest.mock('@/auth/AuthProvider', () => ({ useActive: () => ({ centreId: 'c1', profileId: 'p1' }) }));
jest.mock('@/api/cases', () => ({ ...jest.requireActual('@/api/cases'), getCase: jest.fn(async () => mockCase) }));

const file = (over: Partial<CaseFile> = {}): CaseFile => ({
  id: 'f1',
  centre_id: 'c1',
  kind: 'contract',
  title: 'Accompagnement Ausbildung',
  status: 'open',
  start_date: '2026-11-28',
  price: 450000,
  student_id: 's1',
  student: 'Aïcha Fictive',
  stage_id: 'st2',
  stage_changed_at: '2026-12-13T10:00:00Z',
  closed_at: null,
  staff: false,
  stages: [
    { id: 'st1', code: 'documents', name: null, closes: false },
    { id: 'st2', code: 'review', name: null, closes: false },
    { id: 'st3', code: null, name: 'Envoyé à l’employeur', closes: false },
    { id: 'st4', code: 'closed', name: null, closes: true },
  ],
  documents: [
    { id: 'd1', label: 'Passeport', required: true, status: 'checked', document_id: null, note: null },
    { id: 'd2', label: 'Certificat B1', required: true, status: 'missing', document_id: null, note: null },
    { id: 'd3', label: 'Lettre de motivation', required: true, status: 'rejected', document_id: null, note: 'Nom de l’entreprise' },
    { id: 'd4', label: 'Relevés de notes', required: false, status: 'missing', document_id: null, note: null },
  ],
  appointments: [],
  fees: [{ fee_id: 'x', label: 'Acompte', amount: 150000, paid: 150000, balance: 0, due_date: '2026-11-28', overdue: false }],
  notes: null,
  ...over,
});

describe('contracts and visa files', () => {
  beforeAll(() => changeLanguage('en'));

  it('reads an instalment plan and checks it against the price', () => {
    const r = parseInstalments('Acompte; 150 000; 0\nSolde|300000|30\n\nfoo; x');
    expect(r.items).toEqual([
      { label: 'Acompte', amount: 150000, due_days: 0 },
      { label: 'Solde', amount: 300000, due_days: 30 },
    ]);
    expect(r.bad).toEqual([4]);
    expect(planError(450000, r.items)).toBeNull();
    expect(planError(500000, r.items)).toEqual({ sum: 450000 });
    expect(planError(1, [])).toBeNull();
    expect(parseInstalments(instalmentsText(r.items)).items).toEqual(r.items);
  });

  it('reads a checklist with optional items and counts required progress', () => {
    const c = parseChecklist('Passeport\nRelevés (facultatif)\n\nCV (optional)');
    expect(c).toEqual([
      { label: 'Passeport', required: true },
      { label: 'Relevés', required: false },
      { label: 'CV', required: false },
    ]);
    expect(parseChecklist(checklistText(c))).toEqual(c);
    expect(checklistProgress(file().documents)).toEqual({ done: 1, total: 3 });
  });

  it('labels stages, dates, errors and notifications', () => {
    expect(stageLabel(i18nT, { code: 'review', name: null })).toBe('Review');
    expect(stageLabel(i18nT, { code: 'review', name: 'Contrôle' })).toBe('Contrôle');
    expect(localDateTime('2027-01-15', '9:30')).toBe(new Date('2027-01-15T09:30:00').toISOString());
    expect(localDateTime('15/01/2027', '09:30')).toBeNull();
    expect(caseError(i18nT, 'instalments_sum: 40000 <> 100000')).toContain('40000');
    expect(caseError(i18nT, 'stage_in_use: move the files first')).toBe('This stage has files: move them first.');
    expect(notificationText(i18nT, 'case_stage', { title: 'Visa', stage_code: 'decision' })).toBe('Visa: stage “Decision”');
    expect(notificationTarget('case_appointment', 'c1', { case_id: 'f1' })).toBe('/case/f1');
  });

  it('student: own checklist with send buttons, no notes, no stage moves', async () => {
    mockCase = file();
    renderWithProviders(<CaseScreen />);
    await waitFor(() => expect(screen.getByTestId('case-stage')).toBeTruthy());
    expect(screen.getByText('Stage: Review')).toBeTruthy();
    expect(screen.getByTestId('case-doc-send-Certificat B1')).toBeTruthy();
    expect(screen.getByTestId('case-doc-send-Lettre de motivation')).toBeTruthy();
    expect(screen.queryByTestId('case-doc-send-Passeport')).toBeNull();
    expect(screen.getByText(/Nom de l’entreprise/)).toBeTruthy();
    expect(screen.queryByTestId('case-note')).toBeNull();
    expect(screen.queryByTestId('case-doc-check-Certificat B1')).toBeNull();
    expect(screen.queryByTestId('case-appt-save')).toBeNull();
  });

  it('staff: check and reject, appointments and internal notes', async () => {
    mockCase = file({ staff: true, notes: [{ id: 'n1', kind: 'stage', body: 'review · dossier complet', at: '2026-12-13T10:00:00Z', author: 'Accueil' }] });
    renderWithProviders(<CaseScreen />);
    await waitFor(() => expect(screen.getByTestId('case-note')).toBeTruthy());
    expect(screen.getByTestId('case-doc-check-Certificat B1')).toBeTruthy();
    expect(screen.queryByTestId('case-doc-check-Passeport')).toBeNull();
    expect(screen.getByTestId('case-appt-save')).toBeTruthy();
    expect(screen.getByText('Stage: Review · dossier complet')).toBeTruthy();
    expect(screen.queryByTestId('case-doc-send-Certificat B1')).toBeNull();
  });
});
