import { daysBetween, formatDate, formatDateLong, formatXAF, normalizePhone, percent } from '@/lib/format';

describe('format', () => {
  it('formats XAF with spaces', () => {
    expect(formatXAF(2500)).toBe('2 500 FCFA');
    expect(formatXAF(1234567)).toBe('1 234 567 FCFA');
    expect(formatXAF(0)).toBe('0 FCFA');
    expect(formatXAF(-500)).toBe('-500 FCFA');
  });
  it('formats dates in French style', () => {
    expect(formatDate('2026-12-17')).toBe('17/12/2026');
    expect(formatDateLong('2026-12-17')).toBe('17 déc. 2026');
    expect(formatDateLong('2026-03-01', 'de')).toBe('1 März 2026');
  });
  it('normalises Cameroonian phones', () => {
    expect(normalizePhone('6 90 00 00 03')).toBe('+237690000003');
    expect(normalizePhone('+237 690000003')).toBe('+237690000003');
  });
  it('days between and percent', () => {
    expect(daysBetween('2026-12-01', '2026-12-17')).toBe(16);
    expect(percent(1, 4)).toBe(25);
    expect(percent(1, 0)).toBe(0);
  });
});
