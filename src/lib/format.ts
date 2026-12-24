/** Format an XAF amount as "2 500 FCFA". */
export function formatXAF(amount: number | null | undefined): string {
  const n = Math.round(Number(amount ?? 0));
  const sign = n < 0 ? '-' : '';
  const digits = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${digits} FCFA`;
}

export function toDate(d: string | Date): Date {
  if (d instanceof Date) return new Date(d.getTime());
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
    const [y, m, day] = d.split('-').map(Number);
    return new Date(y, m - 1, day);
  }
  return new Date(d);
}

/** dd-mm-yyyy: the one date format shown everywhere in the app, in every language. */
export function formatDate(d: string | Date | null | undefined): string {
  if (!d) return '';
  const x = toDate(d);
  return `${String(x.getDate()).padStart(2, '0')}-${String(x.getMonth() + 1).padStart(2, '0')}-${x.getFullYear()}`;
}

export function formatTime(t: string | null | undefined): string {
  return t ? t.slice(0, 5) : '';
}

/** ISO date (yyyy-mm-dd) in local time */
export function isoDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function daysBetween(a: string | Date, b: string | Date): number {
  const ms = toDate(b).setHours(0, 0, 0, 0) - toDate(a).setHours(0, 0, 0, 0);
  return Math.round(ms / 86400000);
}

/** International form: `+` or `00` with the country code; 9 digits without either are a Cameroonian number. */
export function normalizePhone(input: string): string {
  const typed = input.trim();
  const digits = typed.replace(/[^0-9]/g, '').replace(/^00/, '');
  if (typed.startsWith('+') || typed.startsWith('00')) return `+${digits}`;
  if (digits.length === 9) return `+237${digits}`;
  return `+${digits}`;
}

export function percent(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/** ISO date N days from today (outside render-time purity rules: call from initialisers). */
export function isoDateFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

/** First and last day (ISO) of the month `offset` months from the current one (0 = this month, -1 = last month). */
export function monthRange(offset = 0): [string, string] {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const last = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
  return [isoDate(first), isoDate(last)];
}

/** dd-mm-yyyy hh:mm in local time */
export function formatDateTime(d: string | Date | null | undefined): string {
  if (!d) return '';
  const x = toDate(d);
  return `${formatDate(x)} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
}

/** "YYYY-MM-DD" that is a real calendar date (rejects 2030-13-45, 2025-02-30). */
export function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** A date typed by a person: 2026-12-31, 31/12/2026, 31.12.2026 or 31-12-2026 → ISO date, else null. */
export function parseDateInput(s: string): string | null {
  const v = s.trim();
  if (isIsoDate(v)) return v;
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(v);
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return isIsoDate(iso) ? iso : null;
}

/** What a date field shows: an ISO date as dd-mm-yyyy; anything else (half-typed text) unchanged. */
export function dateToInput(v: string | null | undefined): string {
  if (!v) return '';
  return isIsoDate(v) ? formatDate(v) : v;
}

/**
 * Typing help for a dd-mm-yyyy field: digits get their dashes (31122026 → 31-12-2026,
 * "31" → "31-" while typing forward), doubled separators collapse. Deleting is left alone.
 */
export function maskDateInput(next: string, prev = ''): string {
  if (next.length <= prev.length) return next;
  const v = next.replace(/[./]/g, '-').replace(/-{2,}/g, '-');
  if (/^\d+$/.test(v) && v.length <= 8) {
    const parts = [v.slice(0, 2), v.slice(2, 4), v.slice(4)].filter(Boolean);
    const out = parts.join('-');
    return v.length === 2 || v.length === 4 ? `${out}-` : out;
  }
  if (/^\d{2}$|^\d{2}-\d{2}$/.test(v)) return `${v}-`;
  return v;
}

/** "dd-mm-yyyy hh:mm" or "yyyy-mm-dd hh:mm" typed by a person → { date (ISO), time }, else null. */
export function parseDateTimeInput(s: string): { date: string; time: string } | null {
  const m = /^(\S+)\s+(\d{1,2}:\d{2})$/.exec(s.trim());
  if (!m || !/^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(m[2])) return null;
  const date = parseDateInput(m[1]);
  return date ? { date, time: m[2].padStart(5, '0') } : null;
}
