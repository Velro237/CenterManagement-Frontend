import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export interface DirectorDashboard {
  day: string;
  centre: string;
  summary_on: boolean;
  collected_day: number;
  payments_day: number;
  collected_month: number;
  expected_month: number;
  overdue_total: number;
  overdue_students: number;
  sessions_day: number;
  sessions_marked: number;
  marked: number;
  present: number;
  absent: number;
  attendance_pct: number | null;
  active_students: number;
  new_enrolments_day: number;
  new_enrolments_7d: number;
  open_tasks: number;
  reports_to_sign: number;
  overrides_7d: number;
  week: { day: string; collected: number; attendance_pct: number | null }[];
  top_overdue: { student: string; balance: number; days_late: number }[];
  classes: { class: string; students: number; attendance_pct: number | null }[];
}

/** Read-only dashboard for the owner and the remote director (role director_viewer). */
export async function getDirectorDashboard(centreId: string, day?: string): Promise<DirectorDashboard> {
  return unwrap(await supabase.rpc('director_dashboard', { p_centre: centreId, p_day: day })) as unknown as DirectorDashboard;
}

/** Share of the month's expected income already collected, 0–100 (null when nothing is expected). */
export function collectionRate(d: Pick<DirectorDashboard, 'collected_month' | 'expected_month'>): number | null {
  if (!d.expected_month) return null;
  return Math.min(100, Math.round((100 * d.collected_month) / d.expected_month));
}

/** Shift an ISO date by n days (UTC arithmetic, no time zone drift). */
export function shiftDay(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
