import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react-native';
import { changeLanguage } from 'i18next';
import React from 'react';

import { waitForCheckout } from '@/api/gaps';
import { PayPlanCard } from '@/features/gaps/PayPlanCard';
import { TransferCard } from '@/features/gaps/TransferCard';
import { useSpeechToText } from '@/lib/speech';
import { renderWithProviders } from './test-utils';

const mockCall = jest.fn();
const mockListeners: Record<string, (e: unknown) => void> = {};
const mockStart = jest.fn();
let mockTargets: unknown[] = [];
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/functions', () => ({ callFunction: (...a: unknown[]) => mockCall(...a) }));
jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));
jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    isRecognitionAvailable: () => true,
    requestPermissionsAsync: async () => ({ granted: true }),
    addListener: (name: string, fn: (e: unknown) => void) => {
      mockListeners[name] = fn;
      return { remove: () => delete mockListeners[name] };
    },
    start: (...a: unknown[]) => mockStart(...a),
    stop: jest.fn(),
  },
}));
jest.mock('@/api/gaps', () => ({
  ...jest.requireActual('@/api/gaps'),
  paidPlans: jest.fn(async () => [
    { id: 'p1', code: 'standard', name: 'Standard', price_month: 15000 },
    { id: 'p2', code: 'premium', name: 'Premium', price_month: 35000 },
  ]),
  transferTargets: jest.fn(async () => mockTargets),
}));

describe('phase-1 gaps', () => {
  beforeAll(() => changeLanguage('en'));
  beforeEach(() => mockCall.mockReset());

  it('waits for the provider until the plan payment is confirmed', async () => {
    mockCall
      .mockResolvedValueOnce({ status: 'pending' })
      .mockResolvedValueOnce({ status: 'pending' })
      .mockResolvedValueOnce({ status: 'paid', amount: 45000, months: 3, plan_until: '2027-03-31' });
    const r = await waitForCheckout('k1', 5, 0, async () => undefined);
    expect(r.status).toBe('paid');
    expect(mockCall).toHaveBeenCalledTimes(3);
    expect(mockCall).toHaveBeenLastCalledWith('plan-checkout', { action: 'status', checkout_id: 'k1' });
  });

  it('owner pays 3 months of the current plan and sees the new end date', async () => {
    mockCall.mockResolvedValueOnce({ checkout_id: 'k1', amount: 45000, status: 'pending' }).mockResolvedValueOnce({ status: 'paid', plan_until: '2027-03-31' });
    const onPaid = jest.fn();
    renderWithProviders(<PayPlanCard centreId="c1" currentCode="standard" onPaid={onPaid} />);
    await waitFor(() => expect(screen.getByTestId('plan-pay-start')).toBeTruthy());
    fireEvent.press(screen.getByTestId('plan-pay-months-3'));
    await waitFor(() => expect(screen.getByText('Total: 45 000 FCFA')).toBeTruthy());
    fireEvent.press(screen.getByTestId('plan-pay-start'));
    await waitFor(() => expect(screen.getByTestId('plan-pay-ok')).toBeTruthy());
    expect(mockCall.mock.calls[0]).toEqual(['plan-checkout', { action: 'start', centre_id: 'c1', plan_id: 'p1', months: 3, phone: undefined }]);
    expect(onPaid).toHaveBeenCalled();
  });

  it('transfer: hidden without another branch, offered with one', async () => {
    mockTargets = [];
    const { unmount } = await renderWithProviders(<TransferCard centreId="e1" studentId="s1" onDone={jest.fn()} />);
    await waitFor(() => expect(screen.queryByTestId('transfer-open')).toBeNull());
    await unmount();
    mockTargets = [{ id: 'e2', name: 'Bonamoussadi', city: 'Douala', classes: [] }];
    renderWithProviders(<TransferCard centreId="e1" studentId="s1" onDone={jest.fn()} />);
    await waitFor(() => expect(screen.getByTestId('transfer-open')).toBeTruthy());
    fireEvent.press(screen.getByTestId('transfer-open'));
    await waitFor(() => expect(screen.getByTestId('transfer-save')).toBeDisabled());
  });

  it('native speech recognition: asks permission, listens in the course language, returns the final text', async () => {
    const onFinal = jest.fn();
    const { result } = await renderHook(() => useSpeechToText(onFinal, 'de'));
    expect(result.current.supported).toBe(true);
    await act(async () => {
      result.current.start();
    });
    await waitFor(() => expect(mockStart).toHaveBeenCalled());
    expect(mockStart.mock.calls[0][0]).toMatchObject({ lang: 'de-DE', interimResults: false });
    act(() => mockListeners.result({ isFinal: false, results: [{ transcript: 'Ich' }] }));
    act(() => mockListeners.result({ isFinal: true, results: [{ transcript: ' Ich heiße Ana ' }] }));
    expect(onFinal).toHaveBeenCalledWith('Ich heiße Ana');
    expect(Object.keys(mockListeners).sort()).toEqual(['end', 'error', 'result']);
    await waitFor(() => expect(result.current.listening).toBe(true));
    await act(async () => mockListeners.end(null));
    // the end event releases every listener
    expect(Object.keys(mockListeners)).toEqual([]);
  });
});
