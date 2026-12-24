import { distinctOptions, enrolmentPhase, fold, inPeriod, matchesSearch, periodRange, timingOf } from '@/lib/filters';
import { isoDate, isoDateFromToday } from '@/lib/format';

describe('list filters', () => {
  it('a running enrolment follows the dates of its course', () => {
    expect(enrolmentPhase('active', '2027-02-01', '2027-05-31', '2026-12-24')).toBe('upcoming');
    expect(enrolmentPhase('active', '2027-02-01', '2027-05-31', '2027-02-01')).toBe('active');
    expect(enrolmentPhase('active', '2027-02-01', '2027-05-31', '2027-06-01')).toBe('ended');
    expect(enrolmentPhase('passed', '2027-02-01', '2027-05-31', '2026-12-24')).toBe('passed');
  });

  it('searches case- and accent-insensitive across fields, every word must match', () => {
    expect(fold('Élodie  ')).toBe('elodie');
    expect(matchesSearch('', 'x')).toBe(true);
    expect(matchesSearch('elodie', 'Élodie Ngono', null)).toBe(true);
    expect(matchesSearch('ngono a2', 'Élodie Ngono', 'A2 Soir')).toBe(true);
    expect(matchesSearch('ngono b1', 'Élodie Ngono', 'A2 Soir')).toBe(false);
  });

  it('finds phone numbers regardless of spaces', () => {
    expect(matchesSearch('677 12', 'Paul', '+237677123456')).toBe(true);
    expect(matchesSearch('699', 'Paul', '+237677123456')).toBe(false);
  });

  it('periods are inclusive date ranges', () => {
    const today = isoDate();
    expect(periodRange('all')).toBeNull();
    expect(periodRange('today')).toEqual([today, today]);
    expect(periodRange('7d')).toEqual([isoDateFromToday(-6), today]);
    expect(inPeriod(today, 'today')).toBe(true);
    expect(inPeriod(isoDateFromToday(-10), '7d')).toBe(false);
    expect(inPeriod(isoDateFromToday(-10), '30d')).toBe(true);
    expect(inPeriod(null, 'all')).toBe(true);
    expect(inPeriod(null, 'month')).toBe(false);
  });

  it('classifies classes and exams as upcoming / running / past', () => {
    expect(timingOf('2026-01-10', '2026-03-01', '2026-02-01')).toBe('running');
    expect(timingOf('2026-03-10', '2026-05-01', '2026-02-01')).toBe('upcoming');
    expect(timingOf('2025-01-10', '2025-03-01', '2026-02-01')).toBe('past');
  });

  it('builds distinct sorted options', () => {
    const rows = [{ id: 'b', n: 'B1' }, { id: 'a', n: 'A2' }, { id: 'b', n: 'B1' }, { id: null, n: 'x' }];
    expect(distinctOptions(rows, (r) => ({ value: r.id, label: r.n }))).toEqual([
      { value: 'a', label: 'A2' },
      { value: 'b', label: 'B1' },
    ]);
  });
});
