import type { AdminCentre } from '@/api/admin';
import { termState } from '@/api/plans';
import { daysBetween, isoDate } from '@/lib/format';
import { matchesSearch } from '@/lib/filters';

/** What needs a look at one centre, worst first. */
export const CENTRE_ALERTS = ['expired', 'expiring', 'no_owner', 'no_login', 'limit'] as const;
export type CentreAlert = (typeof CENTRE_ALERTS)[number];
export const CENTRE_STATUS_COLORS: Record<string, string> = { active: '#0F9D58', suspended: '#C62828' };
export const ALERT_COLORS: Record<CentreAlert, string> = { expired: '#C62828', expiring: '#B45309', no_owner: '#C62828', no_login: '#B45309', limit: '#B45309' };
export const CENTRE_SORTS = ['name', 'newest', 'students', 'income', 'last_login'] as const;
export type CentreSort = (typeof CENTRE_SORTS)[number];

export interface CentreFilter {
  q: string;
  status: 'active' | 'suspended' | null;
  plan: string | null;
  city: string | null;
  /** organisation id, or 'none' for centres outside a network */
  org: string | null;
  alert: CentreAlert | null;
  sort: CentreSort;
}
export const NO_FILTER: CentreFilter = { q: '', status: null, plan: null, city: null, org: null, alert: null, sort: 'name' };

export function daysLeft(c: AdminCentre): number | null {
  return c.plan_until ? daysBetween(isoDate(), c.plan_until) : null;
}

export function centreAlerts(c: AdminCentre): CentreAlert[] {
  const term = termState(daysLeft(c));
  const max = c.effective_limits?.max_students;
  return CENTRE_ALERTS.filter((a) => {
    if (a === 'expired') return term === 'expired';
    if (a === 'expiring') return term === 'soon';
    if (a === 'no_owner') return c.owners.length === 0;
    if (a === 'no_login') return c.owners.length > 0 && !c.owners.some((o) => o.has_account);
    return max != null && c.students >= max * 0.9;
  });
}

export function filterCentres(rows: AdminCentre[], f: CentreFilter): AdminCentre[] {
  const list = rows.filter(
    (c) =>
      matchesSearch(f.q, c.name, c.city, c.organisation_name, c.details?.legal_name, c.contact.phone, c.contact.email, ...c.owners.flatMap((o) => [o.name, o.phone, o.email])) &&
      (!f.status || c.status === f.status) &&
      (!f.plan || c.plan?.code === f.plan) &&
      (!f.city || c.city === f.city) &&
      (!f.org || (f.org === 'none' ? !c.organisation_id : c.organisation_id === f.org)) &&
      (!f.alert || centreAlerts(c).includes(f.alert)),
  );
  const by: Record<CentreSort, (a: AdminCentre, b: AdminCentre) => number> = {
    name: (a, b) => a.name.localeCompare(b.name),
    newest: (a, b) => b.created_at.localeCompare(a.created_at),
    students: (a, b) => b.students - a.students,
    income: (a, b) => b.income_month - a.income_month,
    last_login: (a, b) => (b.last_login_at ?? '').localeCompare(a.last_login_at ?? ''),
  };
  return list.sort((a, b) => by[f.sort](a, b) || a.name.localeCompare(b.name));
}
