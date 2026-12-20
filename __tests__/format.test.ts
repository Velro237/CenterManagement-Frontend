import { dateToInput, daysBetween, formatDate, formatDateTime, formatXAF, maskDateInput, normalizePhone, parseDateInput, parseDateTimeInput, percent } from '@/lib/format';

describe('format', () => {
  it('formats XAF with spaces', () => {
    expect(formatXAF(2500)).toBe('2 500 FCFA');
    expect(formatXAF(1234567)).toBe('1 234 567 FCFA');
    expect(formatXAF(0)).toBe('0 FCFA');
    expect(formatXAF(-500)).toBe('-500 FCFA');
  });
  it('formats every date as dd-mm-yyyy', () => {
    expect(formatDate('2026-12-17')).toBe('17-12-2026');
    expect(formatDate('2026-03-01')).toBe('01-03-2026');
    expect(formatDateTime(new Date(2026, 11, 17, 8, 5))).toBe('17-12-2026 08:05');
  });
  it('date fields: shown as dd-mm-yyyy, typed with dashes, stored as ISO', () => {
    expect(dateToInput('2026-12-31')).toBe('31-12-2026');
    expect(dateToInput('31-12')).toBe('31-12');
    expect(dateToInput('')).toBe('');
    expect(parseDateInput('31-12-2026')).toBe('2026-12-31');
    expect(parseDateInput('2026-12-31')).toBe('2026-12-31');
    expect(parseDateInput('31-02-2026')).toBeNull();
    expect(maskDateInput('31', '3')).toBe('31-');
    expect(maskDateInput('31-12', '31-1')).toBe('31-12-');
    expect(maskDateInput('31122026', '')).toBe('31-12-2026');
    expect(maskDateInput('31-', '31-1')).toBe('31-'); // deleting is left alone
    expect(maskDateInput('31/12/2026', '')).toBe('31-12-2026');
    expect(parseDateTimeInput('15-01-2027 8:00')).toEqual({ date: '2027-01-15', time: '08:00' });
    expect(parseDateTimeInput('15-01-2027')).toBeNull();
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
