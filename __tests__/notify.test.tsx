import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import { isEnabled, messageClass, placeholders, setPref, unknownPlaceholders, whatsappShareUrl } from '@/api/notify';
import NotificationSettingsScreen from '@/app/notification-settings';
import { MessageClassDialog } from '@/features/classes/MessageClassDialog';
import { notificationText } from '@/features/common/notificationText';
import { renderWithProviders } from './test-utils';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, Stack: { Screen: () => null }, useLocalSearchParams: () => ({}) }));
jest.mock('@/lib/open', () => ({ openUrl: jest.fn() }));
jest.mock('@/api/notify', () => ({
  ...jest.requireActual('@/api/notify'),
  getMyPrefs: jest.fn(async () => ({
    kinds: ['payment_reminder', 'overdue', 'class_message'],
    prefs: [{ channel: 'sms', kind: '*', enabled: false }],
    has_phone: true,
    has_email: false,
    push_devices: 0,
  })),
  setPref: jest.fn(async () => undefined),
  messageClass: jest.fn(async () => ({ sent: 12, whatsapp_text: 'Centre – A1 Matin: Cours annulé\nPas de cours demain.' })),
}));

describe('notification helpers', () => {
  it('kind switch wins over the channel switch, default is on', () => {
    const prefs = [
      { channel: 'sms' as const, kind: '*' as const, enabled: false },
      { channel: 'sms' as const, kind: 'receipt' as const, enabled: true },
    ];
    expect(isEnabled(prefs, 'sms', 'overdue')).toBe(false);
    expect(isEnabled(prefs, 'sms', 'receipt')).toBe(true);
    expect(isEnabled(prefs, 'whatsapp', 'overdue')).toBe(true);
  });
  it('checks template placeholders against the standard text', () => {
    expect(placeholders('{{centre}}: {{amount}} {{amount}}')).toEqual(['centre', 'amount']);
    expect(unknownPlaceholders('{{centre}} {{name}} {{amount}} {{iban}}', '{{centre}}: {{amount}} {{due_date}}')).toEqual(['iban']);
  });
  it('builds a WhatsApp share link', () => {
    expect(whatsappShareUrl('a b\nc')).toBe('https://wa.me/?text=a%20b%0Ac');
  });
  it('formats payment notifications', () => {
    const t = ((k: string, o: Record<string, unknown>) => `${k}|${o.amount}|${o.due_date}`) as never;
    expect(notificationText(t, 'payment_overdue', { amount: 35000, due_date: '2027-01-05' })).toMatch(/^notif\.payment_overdue\|35.000 FCFA\|05\/01\/2027$/);
  });
});

describe('notification settings', () => {
  it('shows the stored choice and saves a change', async () => {
    await renderWithProviders(<NotificationSettingsScreen />);
    await waitFor(() => expect(screen.getByTestId('pref-sms')).toBeTruthy());
    expect(screen.getByTestId('pref-sms-all').props.value).toBe(false);
    expect(screen.getByTestId('pref-whatsapp-all').props.value).toBe(true);
    await fireEvent(screen.getByTestId('pref-whatsapp-all'), 'valueChange', false);
    await waitFor(() => expect(setPref).toHaveBeenCalledWith('whatsapp', '*', false));
  });
});

describe('message to a class', () => {
  it('sends and offers the text for the WhatsApp group', async () => {
    await renderWithProviders(<MessageClassDialog classId="k1" visible onDismiss={() => undefined} />);
    await fireEvent.changeText(screen.getByTestId('class-message-title'), 'Cours annulé');
    await fireEvent.changeText(screen.getByTestId('class-message-body'), 'Pas de cours demain.');
    await fireEvent.press(screen.getByTestId('class-message-send'));
    await waitFor(() => expect(screen.getByTestId('class-message-text')).toBeTruthy());
    expect(messageClass).toHaveBeenCalledWith('k1', 'Cours annulé', 'Pas de cours demain.', false);
    expect(screen.getByTestId('class-message-sent')).toBeTruthy();
  });
});
