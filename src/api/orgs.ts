import { filled, type KnownPerson, type OwnerKind, type PersonInput } from '@/api/admin';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export type { PersonInput };

// E3 Filialverbund: organisations above centres (branches).

export interface BranchManager {
  membership_id: string;
  profile_id?: string;
  kind?: OwnerKind;
  name: string;
  phone: string | null;
  email: string | null;
  has_account: boolean;
}
export interface BranchKpis {
  id: string;
  name: string;
  city: string;
  status: 'active' | 'suspended';
  active_students: number;
  active_classes: number;
  teachers: number;
  new_enrolments_month: number;
  income_month: number;
  income_prev_month: number;
  unpaid_total: number;
  overdue_total: number;
  overdue_students: number;
  attendance_rate_30d: number | null;
  pass_rate: number | null;
  /** income of the month by method; mobile = MTN MoMo + Orange Money */
  income_by_method?: IncomeByMethod;
  /** income of the last 6 months, oldest first */
  income_by_month?: { month: string; amount: number }[];
  managers: BranchManager[];
}
export interface IncomeByMethod {
  cash: number;
  mobile: number;
  momo: number;
  orange: number;
  other: number;
}
export type OrgTotals = Pick<
  BranchKpis,
  | 'active_students'
  | 'active_classes'
  | 'teachers'
  | 'new_enrolments_month'
  | 'income_month'
  | 'income_prev_month'
  | 'unpaid_total'
  | 'overdue_total'
  | 'overdue_students'
  | 'income_by_method'
  | 'attendance_rate_30d'
  | 'pass_rate'
> & { branches: number };
export interface OrgOverview {
  organisation: { id: string; name: string; headquarters_id?: string | null };
  branches: BranchKpis[];
  totals: OrgTotals;
  heads: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
  }[];
}
export interface AdminOrganisation {
  id: string;
  name: string;
  contact: { phone?: string; email?: string };
  created_at: string;
  headquarters_id?: string | null;
  centres: { id: string; name: string; city: string; status: string; network?: boolean; students?: number; managers?: string[] }[];
  heads: {
    id: string;
    profile_id: string;
    name: string;
    phone: string | null;
    email: string | null;
    has_account: boolean;
  }[];
}

const rpc = async <T>(fn: string, args?: Record<string, unknown>): Promise<T> => unwrap(await supabase.rpc(fn as never, args as never)) as unknown as T;

export const orgOverview = (orgId: string) => rpc<OrgOverview>('org_overview', { p_org: orgId });
/** Adds a branch manager, or puts them in the place of one (`replaces` = their membership). */
export const setBranchManager = (centreId: string, p: PersonInput, opts: { replaces?: string | null; confirmed?: string } = {}) =>
  rpc<string>('org_set_branch_manager', {
    p_centre: centreId,
    p_full_name: p.full_name.trim(),
    p_phone: p.phone?.trim() || null,
    p_email: p.email?.trim() || null,
    p_replaces: opts.replaces ?? null,
    p_confirmed: opts.confirmed ?? null,
  });
/** Who in the own network has this phone or e-mail? People of other customers are refused, not shown. */
export const responsiblePreview = (centreId: string, p: { phone?: string; email?: string }) =>
  rpc<KnownPerson | null>('responsible_preview', { p_centre: centreId, p_phone: p.phone?.trim() || null, p_email: p.email?.trim() || null });
export const removeBranchManager = (membershipId: string) => rpc<void>('org_remove_branch_manager', { p_membership: membershipId });

export const adminOrganisations = () => rpc<AdminOrganisation[]>('admin_organisations');
export const adminSaveOrganisation = (p: { id?: string; name: string; contact?: Record<string, string> }) => rpc<string>('admin_save_organisation', { p });
export const adminSetCentreOrganisation = (centreId: string, orgId: string | null) =>
  rpc<void>('admin_set_centre_organisation', {
    p_centre: centreId,
    p_org: orgId,
  });
export const adminAddOrgHead = (orgId: string, p: PersonInput, confirmed?: string) =>
  rpc<string>('admin_add_org_head', {
    p_org: orgId,
    p_full_name: p.full_name.trim(),
    p_phone: p.phone?.trim() || null,
    p_email: p.email?.trim() || null,
    p_confirmed: confirmed ?? null,
  });
export const adminRemoveOrgHead = (memberId: string) => rpc<void>('admin_remove_org_head', { p_member: memberId });
export const adminSetHeadquarters = (orgId: string, centreId: string | null) => rpc<void>('admin_set_headquarters', { p_org: orgId, p_centre: centreId });
/** The platform opens a branch in a network; settings, plan and modules are copied from `source` (default: the headquarters). */
export const adminCreateBranch = (orgId: string, b: NewBranch, confirmed?: string) =>
  rpc<string>('admin_create_branch', {
    p_org: orgId,
    p_name: b.name.trim(),
    p_city: b.city.trim(),
    p_manager: b.manager?.full_name.trim() ? { ...filled(b.manager), confirmed } : null,
    p_contact: b.contact ? filled(b.contact) : null,
  });

// ---- pure helpers ----------------------------------------------------------------------------

/** Change in % against the previous month, null when there is no base. */
export function growthPct(now: number, prev: number): number | null {
  if (!prev) return null;
  return Math.round(((now - prev) / prev) * 100);
}

/** Share of each branch in a total (rounded %, 0 when the total is 0). */
export function shareOf(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

/** Membership id to switch to a branch: an own owner membership wins over the organisation entry. */
export function branchMembershipId(memberships: { id: string; role: string; centre_id: string | null }[], centreId: string): string | null {
  const own = memberships.find((m) => m.centre_id === centreId && m.role === 'owner');
  return own?.id ?? null;
}

/** A person needs a name and a phone or an email. */
export function personValid(p: PersonInput): boolean {
  return p.full_name.trim().length >= 2 && !!(p.phone?.trim() || p.email?.trim());
}

// ---- branch comparison ----------------------------------------------------------------------

export type CompareKey = 'income_month' | 'active_students' | 'overdue_total' | 'attendance_rate_30d' | 'pass_rate';

/** Branches sorted for the comparison table: best first (for overdue: highest first, it needs attention). Missing values go last. */
export function sortBranches(branches: BranchKpis[], key: CompareKey): BranchKpis[] {
  return [...branches].sort((a, b) => {
    const x = a[key] == null ? null : Number(a[key]);
    const y = b[key] == null ? null : Number(b[key]);
    if (x == null && y == null) return a.name.localeCompare(b.name);
    if (x == null) return 1;
    if (y == null) return -1;
    return y - x || a.name.localeCompare(b.name);
  });
}

/** Best and worst value of a column (only when at least two branches have a value and they differ). */
export function extremes(values: (number | null | undefined)[]): { max: number; min: number } | null {
  const v = values.filter((x): x is number => x != null).map(Number);
  if (v.length < 2) return null;
  const max = Math.max(...v);
  const min = Math.min(...v);
  return max === min ? null : { max, min };
}

export type BranchAlert =
  | { kind: 'income_drop'; branch: string; pct: number }
  | { kind: 'overdue_high'; branch: string; pct: number }
  | { kind: 'attendance_low'; branch: string; pct: number }
  | { kind: 'pass_low'; branch: string; pct: number }
  | { kind: 'no_manager'; branch: string };

export const ALERT_LIMITS = {
  incomeDrop: -20,
  overdueStudents: 25,
  attendance: 75,
  pass: 60,
};

/** Plain rules that point the head to the branches that need a look. */
export function branchAlerts(branches: BranchKpis[]): BranchAlert[] {
  const out: BranchAlert[] = [];
  for (const b of branches) {
    if (b.status !== 'active') continue;
    const g = growthPct(Number(b.income_month), Number(b.income_prev_month));
    if (g != null && g <= ALERT_LIMITS.incomeDrop) out.push({ kind: 'income_drop', branch: b.name, pct: g });
    const od = Number(b.active_students) > 0 ? Math.round((100 * Number(b.overdue_students)) / Number(b.active_students)) : 0;
    if (od >= ALERT_LIMITS.overdueStudents) out.push({ kind: 'overdue_high', branch: b.name, pct: od });
    if (b.attendance_rate_30d != null && Number(b.attendance_rate_30d) < ALERT_LIMITS.attendance)
      out.push({
        kind: 'attendance_low',
        branch: b.name,
        pct: Number(b.attendance_rate_30d),
      });
    if (b.pass_rate != null && Number(b.pass_rate) < ALERT_LIMITS.pass) out.push({ kind: 'pass_low', branch: b.name, pct: Number(b.pass_rate) });
    if (b.managers.length === 0) out.push({ kind: 'no_manager', branch: b.name });
  }
  return out;
}

// ---- owners open branches (platform switches the right on per centre) ------------------------

export interface BranchRight {
  enabled: boolean;
  can_create: boolean;
  organisation_id: string | null;
  branches: number;
}
export interface NewBranch {
  name: string;
  city: string;
  contact?: { phone?: string; address?: string };
  manager?: PersonInput;
}
export const centreBranchRight = (centreId: string) => rpc<BranchRight>('centre_branch_right', { p_centre: centreId });
export const adminSetBranchRight = (centreId: string, enabled: boolean) =>
  rpc<void>('admin_set_branch_right', {
    p_centre: centreId,
    p_enabled: enabled,
  });
export const ownerCreateBranch = (centreId: string, b: NewBranch, confirmed?: string) =>
  rpc<{ centre_id: string; organisation_id: string }>('owner_create_branch', {
    p_centre: centreId,
    p_name: b.name.trim(),
    p_city: b.city.trim(),
    p_manager_name: b.manager?.full_name.trim() || null,
    p_manager_phone: b.manager?.phone?.trim() || null,
    p_manager_email: b.manager?.email?.trim() || null,
    p_contact: b.contact ? filled(b.contact) : null,
    p_confirmed: confirmed ?? null,
  });

/** A new branch needs a name and a city; a manager, if named, needs a phone or an email. */
export function newBranchValid(b: NewBranch): boolean {
  if (b.name.trim().length < 2 || !b.city.trim()) return false;
  const m = b.manager;
  if (!m || !m.full_name.trim()) return true;
  return personValid(m);
}
