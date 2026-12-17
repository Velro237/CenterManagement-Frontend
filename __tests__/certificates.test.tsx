import { act, fireEvent, screen } from '@testing-library/react-native';
import React from 'react';

import type { CertificateRow } from '@/api/certificates';
import { verifyLink } from '@/app/certificates';
import { isHexColor } from '@/app/certificates/template';
import { CertificateCard } from '@/features/certificates/CertificateCard';
import { VerifyView } from '@/features/certificates/VerifyView';
import { notificationText } from '@/features/common/notificationText';
import i18n from '@/i18n';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, Stack: { Screen: () => null }, useLocalSearchParams: () => ({}) }));
jest.mock('@/auth/AuthProvider', () => ({ useActive: () => ({ centreId: 'c1', role: 'owner', profileId: 'p1' }) }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));

const row = (over: Partial<CertificateRow> = {}): CertificateRow => ({
  id: 'c1', centre_id: 'ce', student_id: 's', student_name: 'Inès Mbarga', class_id: 'k', class_name: 'A1 Matin', level: 'A1',
  number: 'CERT-BD8653-2026-0001', status: 'issued', issued_at: '2026-12-17T10:00:00Z', pdf_path: null, verification_token: 'abc',
  replaced_by: null, revoked_reason: null, created_at: '2026-12-17T09:00:00Z', data: { student_name: 'Inès Mbarga' }, ...over,
});

describe('CertificateCard', () => {
  it('offers approve only on drafts and hides the number until issued', async () => {
    const approve = jest.fn().mockResolvedValue({});
    await renderWithProviders(<CertificateCard c={row({ status: 'draft', number: 'DRAFT-x' })} actions={{ approve, revoke: jest.fn(), reissue: jest.fn() }} />);
    expect(screen.queryByTestId('cert-revoke')).toBeNull();
    expect(screen.getByText(/sans numéro/)).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByTestId('cert-approve')));
    expect(approve).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }));
  });

  it('revoking needs a reason of at least 3 characters', async () => {
    const revoke = jest.fn().mockResolvedValue({});
    const onChanged = jest.fn();
    await renderWithProviders(<CertificateCard c={row()} actions={{ revoke }} onChanged={onChanged} />);
    expect(screen.queryByTestId('cert-approve')).toBeNull();
    await fireEvent.press(screen.getByTestId('cert-revoke'));
    expect(screen.getByTestId('cert-dialog-confirm')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('cert-reason'), 'Fraude');
    await act(async () => fireEvent.press(screen.getByTestId('cert-dialog-confirm')));
    expect(revoke).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }), 'Fraude');
    expect(onChanged).toHaveBeenCalled();
  });

  it('reissue passes the corrected name and the reason', async () => {
    const reissue = jest.fn().mockResolvedValue({});
    await renderWithProviders(<CertificateCard c={row()} actions={{ reissue }} />);
    await fireEvent.press(screen.getByTestId('cert-reissue'));
    await fireEvent.changeText(screen.getByTestId('cert-reissue-name'), 'Inès N. Mbarga');
    await fireEvent.changeText(screen.getByTestId('cert-reason'), 'Faute de frappe');
    await act(async () => fireEvent.press(screen.getByTestId('cert-dialog-confirm')));
    expect(reissue).toHaveBeenCalledWith(expect.anything(), 'Inès N. Mbarga', 'Faute de frappe');
  });

  it('students can share issued certificates only', async () => {
    const share = jest.fn();
    await renderWithProviders(<CertificateCard c={row({ status: 'revoked', revoked_reason: 'Fraude' })} actions={{ share, pdf: jest.fn() }} />);
    expect(screen.queryByTestId('cert-share')).toBeNull();
    expect(screen.getByText('Motif de révocation : Fraude')).toBeTruthy();
  });
});

describe('VerifyView', () => {
  it('shows a valid certificate with the printed data and the disclaimer', async () => {
    await renderWithProviders(<VerifyView v={{ status: 'valid', number: 'CERT-1', type: 'attestation_de_niveau', student_name: 'Inès Mbarga', level: 'A2', centre_name: 'Deutschzentrum Bastos', centre_city: 'Yaoundé', issued_at: '2026-12-01T00:00:00Z' }} />);
    expect(screen.getByTestId('verify-status')).toHaveTextContent('Certificat valide');
    expect(screen.getByText('Attestation de niveau – niveau A2 (CECR)')).toBeTruthy();
    expect(screen.getByText(/pas un certificat d'examen officiel/)).toBeTruthy();
  });
  it('shows the replaced state with the new number', async () => {
    await renderWithProviders(<VerifyView v={{ status: 'replaced', replaced_by_number: 'CERT-2', student_name: 'X', level: 'A1' }} />);
    expect(screen.getByTestId('verify-replaced')).toHaveTextContent('Remplacé par le certificat N° CERT-2');
  });
  it('shows the revoked state', async () => {
    await renderWithProviders(<VerifyView v={{ status: 'revoked', revoked_reason: 'Fraude', student_name: 'X', level: 'A1' }} />);
    expect(screen.getByTestId('verify-status')).toHaveTextContent('Certificat révoqué');
  });
  it('unknown token', async () => {
    await renderWithProviders(<VerifyView v={{ status: 'not_found' }} />);
    expect(screen.getByTestId('verify-status')).toHaveTextContent('Certificat introuvable');
  });
});

describe('helpers', () => {
  it('builds the public verification link and validates colours', () => {
    expect(verifyLink('abc')).toBe('http://localhost:8081/verify/abc');
    expect(isHexColor('#0B5FFF')).toBe(true);
    expect(isHexColor('blue')).toBe(false);
  });
  it('certificate notification text', () => {
    expect(notificationText(i18n.t.bind(i18n), 'certificate_issued', { level: 'A1', number: 'CERT-1' })).toBe('Votre attestation de niveau A1 est émise (N° CERT-1)');
  });
});
