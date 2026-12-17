import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { validatePayment } from '@/api/finance';
import { PaymentForm } from '@/features/finance/PaymentForm';
import { renderWithProviders } from './test-utils';

describe('validatePayment', () => {
  it('accepts a valid cash payment', () => expect(validatePayment(1000, 5000, 'cash', '')).toBeNull());
  it('rejects zero/negative', () => expect(validatePayment(0, 5000, 'cash', '')).toBe('payment.errors.amount_positive'));
  it('rejects more than balance', () => expect(validatePayment(6000, 5000, 'cash', '')).toBe('payment.errors.amount_exceeds'));
  it('requires a reference for mobile money', () => {
    expect(validatePayment(1000, 5000, 'momo', '')).toBe('payment.errors.reference_required');
    expect(validatePayment(1000, 5000, 'orange', 'OM12345')).toBeNull();
  });
});

describe('PaymentForm', () => {
  it('prefills the balance and submits a cash payment', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(<PaymentForm balance={30000} onSubmit={onSubmit} />);
    expect(screen.getByTestId('payment-remaining')).toHaveTextContent(/30 000 FCFA/);
    await fireEvent.changeText(screen.getByTestId('payment-amount'), '10000');
    await fireEvent.press(screen.getByTestId('payment-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ amount: 10000, method: 'cash', reference: '', note: '' }));
  });

  it('blocks amounts above the balance', async () => {
    const onSubmit = jest.fn();
    await renderWithProviders(<PaymentForm balance={5000} onSubmit={onSubmit} />);
    await fireEvent.changeText(screen.getByTestId('payment-amount'), '9000');
    expect(await screen.findByTestId('payment-error')).toHaveTextContent('Le montant dépasse le reste à payer');
    await fireEvent.press(screen.getByTestId('payment-submit'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('requires a reference for MTN MoMo', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    await renderWithProviders(<PaymentForm balance={5000} onSubmit={onSubmit} />);
    await fireEvent.press(screen.getByTestId('method-momo'));
    expect(await screen.findByTestId('payment-error')).toHaveTextContent(/référence Mobile Money/);
    await fireEvent.changeText(screen.getByTestId('payment-reference'), 'MP240001');
    await fireEvent.press(screen.getByTestId('payment-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ method: 'momo', reference: 'MP240001', amount: 5000 })));
  });
});
