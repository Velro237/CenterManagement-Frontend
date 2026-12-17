import { enabledFeatures, parseLimits, termState, usageRatio } from '@/api/plans';
import { notificationText } from '@/features/common/notificationText';
import i18n from '@/i18n';
import { planErrorText } from '@/lib/planError';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

describe('plan helpers', () => {
  it('lists enabled features in display order', () => {
    expect(enabledFeatures({ stats: true, books: true, payroll: false })).toEqual(['books', 'stats']);
    expect(enabledFeatures(null)).toEqual([]);
  });

  it('classifies the term', () => {
    expect(termState(null)).toBe('open');
    expect(termState(-1)).toBe('expired');
    expect(termState(0)).toBe('soon');
    expect(termState(14)).toBe('soon');
    expect(termState(15)).toBe('ok');
  });

  it('parses limits (empty = unlimited)', () => {
    expect(parseLimits({ max_students: ' 300 ', max_staff: '' })).toEqual({ max_students: 300 });
    expect(parseLimits({ max_students: 'abc', max_staff: '0' })).toEqual({ max_staff: 0 });
  });

  it('computes a usage ratio', () => {
    expect(usageRatio(25, 50)).toBe(0.5);
    expect(usageRatio(80, 50)).toBe(1);
    expect(usageRatio(10, null)).toBeNull();
  });

  it('translates the server error for a locked feature', async () => {
    await i18n.changeLanguage('de');
    const t = i18n.t.bind(i18n);
    expect(planErrorText(t, 'feature not in plan: payroll')).toBe('„Lohnabrechnung“ ist in Ihrem Tarif nicht enthalten');
    expect(planErrorText(t, 'feature_not_in_plan')).toContain('nicht enthalten');
    expect(planErrorText(t, 'not allowed')).toBeNull();
  });

  it('describes plan notifications with formatted dates', async () => {
    await i18n.changeLanguage('de');
    const text = notificationText(i18n.t.bind(i18n), 'plan_renewed', { plan: 'Standard', until: '2027-01-31' });
    expect(text).toContain('Standard');
    expect(text).not.toContain('2027-01-31');
  });
});
