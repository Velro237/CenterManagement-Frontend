import fr from '@/i18n/locales/fr.json';
import en from '@/i18n/locales/en.json';
import de from '@/i18n/locales/de.json';
import frOffice from '@/i18n/locales/office/fr.json';
import enOffice from '@/i18n/locales/office/en.json';
import deOffice from '@/i18n/locales/office/de.json';
import { payoutErrorKey, payoutFee, validatePayout } from '@/api/wallet';
import { guessOperator, isCmMobile } from '@/features/wallet/PayoutDialog';
import { maskPhone } from '@/app/wallet';

const limits = { min: 500, max: 500000, daily: 1000000, used_today: 0, fee_fixed: 100, fee_percent: 1, collect_fee_percent: 0 };

describe('payouts', () => {
  it('fee = fixed + percent rounded up (same as SQL)', () => {
    expect(payoutFee(10000, limits)).toBe(200);
    expect(payoutFee(10050, limits)).toBe(201);
    expect(payoutFee(0, limits)).toBe(0);
  });
  it('checks amount, limits, balance including the fee, daily limit', () => {
    const s = { balance: 20000, limits };
    expect(validatePayout(10000, s)).toBeNull();
    expect(validatePayout(0, s)).toBe('wallet.errors.amount');
    expect(validatePayout(100, s)).toBe('wallet.errors.min');
    expect(validatePayout(600000, { balance: 10_000_000, limits })).toBe('wallet.errors.max');
    expect(validatePayout(19900, s)).toBe('wallet.errors.balance');
    expect(validatePayout(10000, { balance: 20000, limits: { ...limits, used_today: 995000 } })).toBe('wallet.errors.daily');
  });
  it('maps server messages', () => {
    expect(payoutErrorKey('insufficient balance: 5 needed, 1 available')).toBe('wallet.errors.balance');
    expect(payoutErrorKey('payout number usable from 2026-12-21')).toBe('wallet.errors.account_hold');
    expect(payoutErrorKey('payroll entry is already paid')).toBe('wallet.errors.already_paid');
    expect(payoutErrorKey('something else')).toBeNull();
  });
  it('operator from the number, Cameroonian numbers only', () => {
    expect(guessOperator('690 12 34 56')).toBe('orange');
    expect(guessOperator('+237 655000000')).toBe('orange');
    expect(guessOperator('677123456')).toBe('mtn');
    expect(isCmMobile('+237 6 77 12 34 56')).toBe(true);
    expect(isCmMobile('12345')).toBe(false);
    expect(maskPhone('237677123456')).toBe('677 12 34 56');
  });
  it('every wallet, payfees and payroll key exists in FR, EN and DE', () => {
    const flat = (o: Record<string, unknown>, p = ''): string[] =>
      Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`]));
    const all = [{ ...fr, ...frOffice }, { ...en, ...enOffice }, { ...de, ...deOffice }] as unknown as Record<string, Record<string, unknown>>[];
    for (const ns of ['wallet', 'payfees', 'payroll'] as const) {
      const keys = flat(all[0][ns]).sort();
      expect(flat(all[1][ns]).sort()).toEqual(keys);
      expect(flat(all[2][ns]).sort()).toEqual(keys);
    }
  });
});
