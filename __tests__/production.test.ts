import * as WebBrowser from 'expo-web-browser';

import { openPaymentPage } from '@/lib/paymentPage';
import i18n from '@/i18n';

jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(() => Promise.resolve({ type: 'opened' })) }));

describe('P2-14 hosted payment page', () => {
  it('opens only https pages from the provider', async () => {
    expect(await openPaymentPage(undefined)).toBe(false);
    expect(await openPaymentPage('http://checkout.example/x')).toBe(false);
    expect(await openPaymentPage('javascript:alert(1)')).toBe(false);
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
    expect(await openPaymentPage('https://checkout.cinetpay.com/payment/tk1')).toBe(true);
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('https://checkout.cinetpay.com/payment/tk1');
  });
});

describe('P2-14 languages on demand', () => {
  it('French is bundled and is the fallback for missing keys', () => {
    expect(i18n.options.partialBundledLanguages).toBe(true);
    expect(i18n.hasResourceBundle('fr', 'translation')).toBe(true);
    expect(i18n.t('common.load_more', { lng: 'xx' })).toBe(i18n.t('common.load_more', { lng: 'fr' }));
  });
});
