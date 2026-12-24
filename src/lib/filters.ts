import { isoDate, isoDateFromToday, monthRange, toDate } from './format';

/** Case- and accent-insensitive text for searching ("Élodie" matches "elodie"). */
export function fold(s: string | null | undefined): string {
  return (s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** True when every word of the query occurs in one of the fields (empty query matches everything). */
export function matchesSearch(query: string, ...fields: (string | number | null | undefined)[]): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = fields.map((f) => fold(f == null ? '' : String(f))).join(' ');
  const digits = hay.replace(/[^0-9]/g, '');
  return words.every((w) => hay.includes(w) || (/^[0-9+ ]{3,}$/.test(w) && digits.includes(w.replace(/[^0-9]/g, ''))));
}

export const PERIODS = ['all', 'today', '7d', '30d', 'month', 'last_month', 'year'] as const;
export type Period = (typeof PERIODS)[number];

/** Inclusive ISO date range of a period, or null for "all". */
export function periodRange(p: Period): [string, string] | null {
  const today = isoDate();
  switch (p) {
    case 'today':
      return [today, today];
    case '7d':
      return [isoDateFromToday(-6), today];
    case '30d':
      return [isoDateFromToday(-29), today];
    case 'month':
      return monthRange(0);
    case 'last_month':
      return monthRange(-1);
    case 'year':
      return [`${today.slice(0, 4)}-01-01`, `${today.slice(0, 4)}-12-31`];
    default:
      return null;
  }
}

/** Is the date (ISO date or timestamp) inside the period? Rows without a date only match "all". */
export function inPeriod(date: string | null | undefined, p: Period): boolean {
  const r = periodRange(p);
  if (!r) return true;
  if (!date) return false;
  const d = isoDate(toDate(date));
  return d >= r[0] && d <= r[1];
}

/** Upcoming / running / past for something with a start and an end date (ISO). */
export type Timing = 'upcoming' | 'running' | 'past';
export function timingOf(start: string | null | undefined, end: string | null | undefined, today = isoDate()): Timing {
  if (start && start > today) return 'upcoming';
  if (end && end < today) return 'past';
  return 'running';
}

/** Label key of an enrolment: a running one follows the dates of its course ("active" alone does not mean that it has started). */
export function enrolmentPhase(status: string, start: string | null | undefined, end: string | null | undefined, today = isoDate()): string {
  if (status !== 'active') return status;
  const timing = timingOf(start, end, today);
  return timing === 'running' ? 'active' : timing === 'upcoming' ? 'upcoming' : 'ended';
}

/** Distinct, sorted options from rows (empty values dropped). */
export function distinctOptions<T>(rows: T[], get: (r: T) => { value: string | null | undefined; label: string | null | undefined }): { value: string; label: string }[] {
  const m = new Map<string, string>();
  for (const r of rows) {
    const { value, label } = get(r);
    if (value && !m.has(value)) m.set(value, label || value);
  }
  return [...m.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
}
