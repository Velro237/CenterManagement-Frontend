import type { PlatformRight } from '@/auth/types';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

// ---- types -----------------------------------------------------------------------------------
export interface CommissionSettings {
  app_pass_price: number;
  centre_share: number;
}
export const CENTRE_LIMIT_KEYS = ['max_students', 'max_staff', 'max_teachers', 'max_classes'] as const;
export type CentreLimitKey = (typeof CENTRE_LIMIT_KEYS)[number];
export type CentreLimits = Partial<Record<CentreLimitKey, number>>;
/** owner of the business, or a manager appointed for one branch */
export type OwnerKind = 'owner' | 'manager';
export interface PersonInput {
  full_name: string;
  phone?: string;
  email?: string;
}
/** A person who already has the phone or e-mail that was typed. */
export interface KnownPerson {
  id: string;
  full_name: string;
  phone?: string | null;
  email?: string | null;
  has_account: boolean;
  roles?: { role: string; centre_name: string | null }[];
}
export const CENTRE_KINDS = ['language_centre', 'training_centre', 'school', 'exam_centre', 'other'] as const;
export type CentreKind = (typeof CENTRE_KINDS)[number];
/** Master data beyond name, city and contact (the keys the server accepts). */
export interface CentreDetails {
  kind?: CentreKind;
  legal_name?: string;
  registration_no?: string;
  tax_no?: string;
  authorisation_no?: string;
  opened_on?: string;
  expected_students?: number;
  country?: string;
  region?: string;
  district?: string;
  website?: string;
  contact_person?: string;
  contact_role?: string;
  notes?: string;
}
export interface OwnerRef {
  kind?: OwnerKind;
  membership_id: string;
  profile_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  has_account: boolean;
}
export interface AdminCentre {
  id: string;
  name: string;
  city: string;
  status: 'active' | 'suspended';
  status_reason: string | null;
  limits: CentreLimits;
  commission_settings: CommissionSettings;
  contact: { phone?: string; email?: string; address?: string; whatsapp?: string };
  created_at: string;
  details?: CentreDetails;
  modules?: Record<string, boolean>;
  organisation_id?: string | null;
  organisation_name?: string | null;
  is_headquarters?: boolean;
  /** the platform's own online centre */
  is_platform?: boolean;
  /** plan in force (after the term: the fallback plan) */
  plan?: { id: string; code: string; name: string } | null;
  plan_until?: string | null;
  /** limits in force: exception of the centre, else the plan */
  effective_limits?: Partial<Record<CentreLimitKey, number | null>>;
  owners: OwnerRef[];
  students: number;
  staff: number;
  active_classes: number;
  income_month: number;
  platform_commission_month: number;
  active_passes: number;
  ai_cost_30d: number;
  last_login_at: string | null;
}
export interface PlatformOverview {
  /** the income numbers are hidden without the billing right */
  restricted?: boolean;
  centres_active: number;
  centres_suspended: number;
  students: number;
  staff: number;
  income_month: number;
  platform_commission_month: number;
  active_passes: number;
  ai_cost_30d: number;
  commission_by_month: { month: string; amount: number; passes: number }[];
}
export interface CentreMember {
  membership_id: string;
  profile_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: 'owner' | 'front_desk' | 'teacher';
  status: 'active' | 'suspended' | 'invited';
  has_account: boolean;
}
export interface CentreDetail {
  centre: Omit<AdminCentre, 'owners' | 'students' | 'staff' | 'active_classes' | 'income_month' | 'platform_commission_month' | 'active_passes' | 'ai_cost_30d' | 'last_login_at'>;
  members: CentreMember[];
  kpis: {
    students: number;
    active_enrolments: number;
    classes: number;
    income_month: number;
    unpaid_total: number;
    platform_commission_month: number;
    active_passes: number;
    ai_cost_30d: number;
    open_events: number;
  };
  income_by_month: { month: string; amount: number }[];
}
export interface UserMembership {
  membership_id: string;
  role: string;
  status: 'active' | 'suspended' | 'invited';
  centre_id: string | null;
  centre_name: string | null;
  student_number: string | null;
}
export interface UserHit {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  has_account: boolean;
  memberships: UserMembership[];
}
export type Audience = 'owners' | 'staff' | 'all';
export type StaffRole = 'front_desk' | 'teacher' | 'tutor' | 'director_viewer';
export interface StaffRow {
  membership_id: string;
  profile_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  role: 'owner' | StaffRole;
  status: 'active' | 'suspended' | 'invited';
  has_account: boolean;
  is_me: boolean;
  open_classes: number;
  /** front desk only: the five switchable rights */
  rights?: StaffRights | null;
  avatar_path?: string | null;
  employment?: {
    job_title: string | null;
    start_date: string | null;
    end_date: string | null;
    work_time: 'full_time' | 'part_time' | 'flexible';
    weekly_hours: number | null;
    pay_type: 'monthly' | 'hourly';
    monthly_salary: number | null;
  } | null;
  hourly_rate?: number | null;
}
export const STAFF_RIGHTS = ['payments', 'fees', 'students', 'delete', 'finance', 'grades', 'rooms', 'schedule', 'classes', 'teachers', 'prices'] as const;
export type StaffRight = (typeof STAFF_RIGHTS)[number];
export type StaffRights = Record<StaffRight, boolean>;
/** roles the owner can invite: staff roles plus a co-manager (owner) outside a network */
export type InviteRole = StaffRole | 'owner';

// ---- super admin -----------------------------------------------------------------------------
export async function getPlatformOverview(): Promise<PlatformOverview> {
  return unwrap(await supabase.rpc('admin_platform_overview')) as never;
}
export async function listAdminCentres(): Promise<AdminCentre[]> {
  return unwrap(await supabase.rpc('admin_centres', {})) as never;
}
export interface NewCentreBranch {
  name: string;
  city: string;
  manager?: PersonInput & { confirmed?: string };
}
export interface NewCentre {
  name: string;
  city: string;
  contact: { phone?: string; email?: string; address?: string };
  details: CentreDetails;
  /** languages the centre teaches */
  languages: string[];
  owner: PersonInput & { confirmed?: string };
  organisation: { mode: 'none' } | { mode: 'existing'; id: string; headquarters?: boolean } | { mode: 'new'; name: string };
  plan_id?: string;
  plan_until?: string;
  branch_right?: boolean;
  branches: NewCentreBranch[];
}
/** Text fields without the empty ones. */
export function filled<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(o)
      .map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
      .filter(([, v]) => v !== '' && v !== null && v !== undefined),
  ) as Partial<T>;
}
/** Creates the centre with everything around it in one step (nothing is created when one part fails). */
export async function onboardCentre(c: NewCentre): Promise<{ centre_id: string; organisation_id: string | null; branches: string[]; owner: string }> {
  const p = {
    ...filled({ name: c.name, city: c.city, plan_id: c.plan_id, plan_until: c.plan_until }),
    languages: c.languages,
    contact: filled(c.contact),
    details: filled(c.details),
    owner: filled(c.owner),
    organisation: c.organisation,
    branch_right: !!c.branch_right,
    branches: c.branches.map((b) => ({ ...filled({ name: b.name, city: b.city }), ...(b.manager?.full_name.trim() ? { manager: filled(b.manager) } : {}) })),
  };
  return unwrap(await supabase.rpc('admin_onboard_centre', { p: p as never })) as never;
}
export async function updateCentre(id: string, patch: Record<string, unknown>): Promise<void> {
  unwrap(await supabase.rpc('admin_update_centre', { p_centre: id, p_patch: patch as never }));
}
export async function setCentreLanguages(id: string, languages: string[]): Promise<string[]> {
  return unwrap(await supabase.rpc('admin_set_centre_languages', { p_centre: id, p_languages: languages })) as string[];
}
export async function setCentreStatus(id: string, status: 'active' | 'suspended', reason?: string): Promise<void> {
  unwrap(await supabase.rpc('admin_set_centre_status', { p_centre: id, p_status: status, p_reason: reason || undefined }));
}
/** Adds a responsible person, or puts them in the place of one (`replaces` = their membership). */
export async function addOwner(centreId: string, o: PersonInput, opts: { kind: OwnerKind; replaces?: string | null; confirmed?: string }): Promise<string> {
  return unwrap(
    await supabase.rpc('admin_add_owner', {
      p_centre: centreId,
      p_full_name: o.full_name.trim(),
      p_phone: o.phone?.trim() || undefined,
      p_email: o.email?.trim() || undefined,
      p_kind: opts.kind,
      p_replaces: opts.replaces ?? undefined,
      p_confirmed: opts.confirmed,
    }),
  ) as string;
}
export async function setOwnerKind(membershipId: string, kind: OwnerKind): Promise<void> {
  unwrap(await supabase.rpc('admin_set_owner_kind', { p_membership: membershipId, p_kind: kind }));
}
/** Who already has this phone or e-mail (platform view, all centres)? */
export async function contactPreview(p: { phone?: string; email?: string }): Promise<KnownPerson | null> {
  return unwrap(await supabase.rpc('admin_contact_preview', { p_phone: p.phone?.trim() || undefined, p_email: p.email?.trim() || undefined })) as never;
}
/** Name, phone and e-mail of a person; owners pass their centre. */
export async function updatePerson(profileId: string, patch: Partial<PersonInput>, centreId?: string): Promise<void> {
  unwrap(await supabase.rpc('update_person', { p_profile: profileId, p_patch: patch as never, p_centre: centreId }));
}
/** Signs the person out on all devices. */
export async function revokeSessions(profileId: string): Promise<number> {
  return unwrap(await supabase.rpc('admin_revoke_sessions', { p_profile: profileId })) as number;
}
export interface DuplicateContact {
  kind: 'phone' | 'email';
  value: string;
  people: KnownPerson[];
}
export async function duplicateContacts(): Promise<DuplicateContact[]> {
  return unwrap(await supabase.rpc('admin_duplicate_contacts')) as never;
}

export interface TeamMember {
  membership_id: string;
  profile_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  role: 'super_admin' | 'platform_staff';
  status: 'active' | 'suspended' | 'invited';
  has_account: boolean;
  is_me: boolean;
  permissions: Record<PlatformRight, boolean>;
  last_login_at: string | null;
}
export async function platformTeam(): Promise<TeamMember[]> {
  return unwrap(await supabase.rpc('admin_team')) as never;
}
export async function addTeamMember(p: PersonInput, role: TeamMember['role'], rights: Partial<Record<PlatformRight, boolean>>, confirmed?: string): Promise<void> {
  unwrap(
    await supabase.rpc('admin_save_team_member', {
      p_full_name: p.full_name.trim(),
      p_role: role,
      p_permissions: rights as never,
      p_phone: p.phone?.trim() || undefined,
      p_email: p.email?.trim() || undefined,
      p_confirmed: confirmed,
    }),
  );
}
export async function updateTeamMember(
  membershipId: string,
  p: { role?: TeamMember['role']; permissions?: Partial<Record<PlatformRight, boolean>>; status?: 'active' | 'suspended'; remove?: boolean },
): Promise<void> {
  unwrap(await supabase.rpc('admin_update_team_member', { p_membership: membershipId, p_role: p.role, p_permissions: p.permissions as never, p_status: p.status, p_remove: p.remove }));
}

/** Used and allowed numbers of a centre (limit null = unlimited). */
export type CentreUsage = Record<CentreLimitKey, { used: number; limit: number | null }>;
export async function centreUsage(centreId: string): Promise<CentreUsage> {
  return unwrap(await supabase.rpc('centre_usage', { p_centre: centreId })) as never;
}
export async function getCentreDetail(id: string, reason: string): Promise<CentreDetail> {
  return unwrap(await supabase.rpc('admin_centre_detail', { p_centre: id, p_reason: reason })) as never;
}
export async function searchUsers(q: string): Promise<UserHit[]> {
  return unwrap(await supabase.rpc('admin_search_users', { p_query: q })) as never;
}
export async function setMembershipStatus(id: string, status: 'active' | 'suspended', reason?: string): Promise<void> {
  unwrap(await supabase.rpc('admin_set_membership_status', { p_membership: id, p_status: status, p_reason: reason || undefined }));
}
export async function broadcast(title: string, body: string, audience: Audience, centres: string[] | null): Promise<number> {
  return unwrap(
    await supabase.rpc('admin_broadcast', { p_title: title.trim(), p_body: body.trim(), p_audience: audience, p_centres: centres && centres.length ? centres : undefined }),
  ) as number;
}

// ---- owner: staff ----------------------------------------------------------------------------
export async function listStaff(centreId: string): Promise<StaffRow[]> {
  return unwrap(await supabase.rpc('staff_list', { p_centre: centreId })) as never;
}
export async function inviteStaff(centreId: string, s: { full_name: string; role: InviteRole; phone?: string; email?: string }): Promise<string> {
  return unwrap(
    await supabase.rpc('invite_staff', {
      p_centre: centreId,
      p_full_name: s.full_name.trim(),
      p_role: s.role,
      p_phone: s.phone?.trim() || undefined,
      p_email: s.email?.trim() || undefined,
    }),
  ) as string;
}
export async function setStaffStatus(id: string, status: 'active' | 'suspended'): Promise<void> {
  unwrap(await supabase.rpc('set_staff_status', { p_membership: id, p_status: status }));
}
export async function changeStaffRole(id: string, role: StaffRole): Promise<void> {
  unwrap(await supabase.rpc('change_staff_role', { p_membership: id, p_role: role }));
}
export async function removeStaff(id: string): Promise<void> {
  unwrap(await supabase.rpc('remove_staff', { p_membership: id }));
}
export async function setStaffRights(id: string, rights: Partial<StaffRights>): Promise<StaffRights> {
  return unwrap(await supabase.rpc('set_staff_rights', { p_membership: id, p_rights: rights })) as unknown as StaffRights;
}
export async function getMyRights(centreId: string): Promise<StaffRights> {
  return unwrap(await supabase.rpc('my_rights', { p_centre: centreId })) as unknown as StaffRights;
}

// ---- helpers ---------------------------------------------------------------------------------
/** Validates the commission form; returns an i18n key or null. */
export function commissionError(price: string, share: string): string | null {
  const p = Number(price);
  const s = Number(share);
  if (!Number.isInteger(p) || !Number.isInteger(s) || p < 0 || s < 0 || price.trim() === '' || share.trim() === '') return 'platform.errors.commission_number';
  if (s > p) return 'platform.errors.commission_share';
  return null;
}

/** Limits form → server patch (empty = no limit). Returns null if a value is invalid. */
export function limitsPatch(input: Partial<Record<CentreLimitKey, string>>): CentreLimits | null {
  const out: CentreLimits = {};
  for (const k of CENTRE_LIMIT_KEYS) {
    const trimmed = (input[k] ?? '').trim();
    if (!trimmed) continue;
    if (!/^\d+$/.test(trimmed)) return null;
    out[k] = Number(trimmed);
  }
  return out;
}

/** Maps known server errors to i18n keys (falls back to the raw message). */
const ERROR_KEYS: [RegExp, string][] = [
  [/reason required/, 'platform.errors.reason'],
  [/already a member with this role/, 'staff.errors.duplicate'],
  [/teacher still has open classes/, 'staff.errors.open_classes'],
  [/at least one active owner/, 'platform.errors.last_owner'],
  [/phone or email required/, 'platform.errors.contact'],
  [/invalid email/, 'platform.errors.email'],
  [/limit reached/, 'platform.errors.limit'],
  [/query too short/, 'platform.errors.query'],
  [/plan in use/, 'plan.errors.in_use'],
  [/default plan/, 'plan.errors.default'],
  [/plan code exists/, 'plan.errors.code'],
];
export function adminErrorKey(message: string): string | null {
  return ERROR_KEYS.find(([re]) => re.test(message))?.[1] ?? null;
}
