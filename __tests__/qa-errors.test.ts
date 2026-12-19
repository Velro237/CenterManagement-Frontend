import i18n from '@/i18n';
import { errorKey, errorText } from '@/lib/errors';
import { isIsoDate } from '@/lib/format';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const t = i18n.t.bind(i18n);

describe('server errors are shown in the UI language', () => {
  it('maps generic server messages', () => {
    expect(errorKey('not allowed')).toBe('errors.forbidden');
    expect(errorKey('owner only')).toBe('errors.forbidden');
    expect(errorKey('class not found')).toBe('errors.not_found');
    expect(errorKey('invalid phone')).toBe('errors.phone');
    expect(errorKey('date/time field value out of range: "2030-13-45"')).toBe('errors.date');
    expect(errorKey('Error sending confirmation OTP to provider: Post "https://api.twilio.com"')).toBe('errors.sms');
    expect(errorKey('only the centre owner can approve certificates')).toBeNull();
  });

  it('translates, keeps specific mappings and unknown text', () => {
    expect(errorText(t, new Error('not allowed'))).toBe(i18n.t('errors.forbidden'));
    expect(errorText(t, new Error('TypeError: Failed to fetch'))).toBe(i18n.t('errors.network'));
    expect(errorText(t, new Error('query too short'))).toBe(i18n.t('platform.errors.query'));
    expect(errorText(t, new Error('teacher still has open classes'))).toBe(i18n.t('staff.errors.open_classes'));
    expect(errorText(t, new Error('something very specific'))).toBe('something very specific');
    expect(errorText(t, null)).toBe(i18n.t('common.error'));
  });
});

describe('isIsoDate', () => {
  it('accepts real calendar dates only', () => {
    expect(isIsoDate('2004-06-12')).toBe(true);
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2025-02-29')).toBe(false);
    expect(isIsoDate('2030-13-45')).toBe(false);
    expect(isIsoDate('12/06/2004')).toBe(false);
  });
});
