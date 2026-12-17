import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

// E3 Filialverbund: organisations above centres (branches).

export interface BranchManager {
  membership_id: string;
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
  managers: BranchManager[];
}
export type OrgTotals = Pick<
  BranchKpis,
  'active_students' | 'active_classes' | 'teachers' | 'new_enrolments_month' | 'income_month' | 'income_prev_month' | 'unpaid_total' | 'overdue_total' | 'overdue_students'
> & { branches: number };
export interface OrgOverview {
  organisation: { id: string; name: string };
  branches: BranchKpis[];
  totals: OrgTotals;
  heads: { id: string; name: string; phone: string | null; email: string | null }[];
}
export interface AdminOrganisation {
  id: string;
  name: string;
  contact: { phone?: string; email?: string };
  created_at: string;
  centres: { id: string; name: string; city: string; status: string }[];
  heads: { id: string; profile_id: string; name: string; phone: string | null; email: string | null; has_account: boolean }[];
}
export interface PersonInput {
  full_name: string;
  phone?: string;
  email?: string;
}

const rpc = async <T>(fn: string, args?: Record<string, unknown>): Promise<T> => unwrap(await supabase.rpc(fn as never, args as never)) as unknown as T;

export const orgOverview = (orgId: string) => rpc<OrgOverview>('org_overview', { p_org: orgId });
export const setBranchManager = (centreId: string, p: PersonInput, replace = false) =>
  rpc<string>('org_set_branch_manager', { p_centre: centreId, p_full_name: p.full_name.trim(), p_phone: p.phone?.trim() || null, p_email: p.email?.trim() || null, p_replace: replace });
export const removeBranchManager = (membershipId: string) => rpc<void>('org_remove_branch_manager', { p_membership: membershipId });

export const adminOrganisations = () => rpc<AdminOrganisation[]>('admin_organisations');
export const adminSaveOrganisation = (p: { id?: string; name: string; contact?: Record<string, string> }) => rpc<string>('admin_save_organisation', { p });
export const adminSetCentreOrganisation = (centreId: string, orgId: string | null) => rpc<void>('admin_set_centre_organisation', { p_centre: centreId, p_org: orgId });
export const adminAddOrgHead = (orgId: string, p: PersonInput) =>
  rpc<string>('admin_add_org_head', { p_org: orgId, p_full_name: p.full_name.trim(), p_phone: p.phone?.trim() || null, p_email: p.email?.trim() || null });
export const adminRemoveOrgHead = (memberId: string) => rpc<void>('admin_remove_org_head', { p_member: memberId });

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
