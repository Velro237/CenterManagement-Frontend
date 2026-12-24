import type { InviteRole, StaffRights, StaffRole } from '@/api/admin';
import { checkWindows, type Window } from '@/api/planning';
import { uiLanguage } from '@/i18n';
import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { compressImage, randomId } from '@/lib/upload';
import { unwrap } from '@/lib/useAsync';

export type WorkTime = 'full_time' | 'part_time' | 'flexible';
export type PayType = 'monthly' | 'hourly';
/** permanent = no agreed end, fixed_term = ends on end_date */
export type ContractType = 'permanent' | 'fixed_term';
export const WORK_TIMES: WorkTime[] = ['full_time', 'part_time', 'flexible'];

export interface Employment {
  job_title: string | null;
  start_date: string | null;
  end_date: string | null;
  /** null: entered before contract types existed */
  contract_type?: ContractType | null;
  work_time: WorkTime;
  weekly_hours: number | null;
  pay_type: PayType;
  monthly_salary: number | null;
  notes?: string | null;
}

/** What the add / edit form sends; missing keys stay unchanged on the server. */
export interface EmploymentInput {
  job_title?: string;
  start_date?: string | null;
  end_date?: string | null;
  contract_type?: ContractType;
  /** concrete weekly hours (also the availability used for planning); missing = unchanged */
  work_hours?: Window[];
  work_time?: WorkTime;
  weekly_hours?: number | null;
  pay_type?: PayType;
  monthly_salary?: number | null;
  hourly_rate?: number | null;
  notes?: string;
}

/** Hourly pay is only for people who give lessons. */
export function canBePaidHourly(role: InviteRole | 'owner'): boolean {
  return role === 'teacher' || role === 'tutor';
}

/** Form fields (strings) → server payload; empty numbers are left out, invalid ones throw a field key. */
export function employmentPayload(
  f: { job_title: string; start_date: string; end_date?: string; work_time: WorkTime; weekly_hours: string; pay_type: PayType; salary: string; rate: string; notes?: string; contract_type?: ContractType; work_hours?: Window[] },
  role: InviteRole | 'owner',
): EmploymentInput {
  const num = (v: string) => (v.trim() === '' ? null : Number(v.replace(/[\s.]/g, '').replace(',', '.')));
  const hours = num(f.weekly_hours);
  if (hours !== null && !(hours > 0 && hours <= 80)) throw new Error('weekly_hours');
  const pay: PayType = canBePaidHourly(role) ? f.pay_type : 'monthly';
  const salary = num(f.salary);
  const rate = num(f.rate);
  if (salary !== null && !(Number.isInteger(salary) && salary >= 0)) throw new Error('salary');
  if (rate !== null && !(Number.isInteger(rate) && rate >= 0)) throw new Error('rate');
  if (f.start_date && !/^\d{4}-\d{2}-\d{2}$/.test(f.start_date)) throw new Error('start_date');
  if (f.end_date && !/^\d{4}-\d{2}-\d{2}$/.test(f.end_date)) throw new Error('end_date');
  if (f.start_date && f.end_date && f.end_date < f.start_date) throw new Error('end_date');
  if (f.contract_type === 'fixed_term' && !f.end_date) throw new Error('end_date_required');
  if (f.work_hours && checkWindows(f.work_hours)) throw new Error('work_hours');
  const out: EmploymentInput = {
    job_title: f.job_title.trim(),
    start_date: f.start_date || null,
    work_time: f.work_time,
    weekly_hours: hours,
    pay_type: pay,
  };
  if (f.end_date !== undefined) out.end_date = f.end_date || null;
  if (f.contract_type) out.contract_type = f.contract_type;
  if (f.work_hours) out.work_hours = f.work_hours;
  if (f.notes !== undefined) out.notes = f.notes;
  if (pay === 'monthly') out.monthly_salary = salary;
  else if (rate !== null) out.hourly_rate = rate;
  return out;
}

export interface StaffContact {
  id: string;
  full_name: string;
  has_account: boolean;
  phone?: string | null;
  email?: string | null;
  /** roles the person already has in this centre */
  roles?: string[];
  /** false: the typed name belongs to somebody else than the known contact */
  same_name?: boolean;
}

export async function staffContactPreview(centreId: string, phone: string, email: string, fullName: string): Promise<StaffContact | null> {
  return unwrap(await supabase.rpc('staff_contact_preview', { p_centre: centreId, p_phone: phone, p_email: email, p_full_name: fullName })) as unknown as StaffContact | null;
}

type AddedStaff = StaffContact & { profile_id: string; phone: string | null; email: string | null };

export async function addStaff(
  centreId: string,
  s: { full_name: string; role: InviteRole; phone?: string; email?: string },
  employment: EmploymentInput | null,
  confirmedProfile?: string,
): Promise<AddedStaff> {
  return unwrap(
    await supabase.rpc('add_staff_confirmed', {
      p_centre: centreId,
      p_full_name: s.full_name.trim(),
      p_role: s.role,
      p_phone: s.phone?.trim() || undefined,
      p_email: s.email?.trim() || undefined,
      p_employment: (employment ?? undefined) as never,
      p_confirmed_profile: confirmedProfile,
    }),
  ) as unknown as AddedStaff;
}

export async function setStaffEmployment(membershipId: string, e: EmploymentInput): Promise<Employment & { hourly_rate: number | null }> {
  return unwrap(await supabase.rpc('set_staff_employment', { p_membership: membershipId, p: e as never })) as never;
}

export interface StaffPrivate {
  address: string | null;
  city: string | null;
  nationality: string | null;
  id_number: string | null;
  emergency_name: string | null;
  emergency_phone: string | null;
}
/** Changed fields only; '' clears a field. */
export type StaffProfilePatch = Partial<Record<'full_name' | 'phone' | 'email' | 'date_of_birth' | 'place_of_birth' | 'gender' | keyof StaffPrivate, string>>;
export async function updateStaffProfile(membershipId: string, patch: StaffProfilePatch): Promise<void> {
  unwrap(await supabase.rpc('update_staff_profile', { p_membership: membershipId, p: patch as never }));
}

export interface StaffClass {
  id: string;
  name: string;
  status: 'planned' | 'active' | 'finished';
  start_date: string;
  end_date: string;
  room: string | null;
  as_role: 'teacher' | 'tutor' | 'substitute';
  students: number;
}
export interface StaffPayrollEntry {
  id: string;
  period_start: string;
  period_end: string;
  hours: number;
  rate: number;
  gross: number;
  net: number;
  status: 'draft' | 'final';
  pay_type: PayType;
  salary: number;
  paid_at: string | null;
  paid_method: string | null;
}
export interface StaffContractRow {
  id: string;
  title: string;
  status: 'draft' | 'signed';
  signed_on: string | null;
  created_at: string;
  updated_at: string;
}
export interface StaffDetail {
  membership_id: string;
  profile_id: string;
  role: 'owner' | StaffRole;
  status: 'active' | 'suspended' | 'invited';
  member_since: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  date_of_birth: string | null;
  place_of_birth: string | null;
  gender: string | null;
  /** why name, contact and birth data cannot be changed here: platform team, works elsewhere, another owner */
  identity_lock: 'platform' | 'elsewhere' | 'owner' | null;
  details: StaffPrivate | null;
  work_hours: Window[];
  avatar_path: string | null;
  has_account: boolean;
  is_me: boolean;
  last_sign_in_at: string | null;
  open_classes: number;
  rights: StaffRights | null;
  employment: (Employment & { id: string; created_at: string; updated_at: string }) | null;
  hourly_rate: number | null;
  practice_rate: number | null;
  classes: StaffClass[];
  activity: {
    sessions_month: number;
    hours_month: number;
    payments_month: number;
    payments_month_amount: number;
    last_sessions: StaffSession[];
    recent: { at: string; action: string; table_name: string | null }[];
  };
  absences: StaffAbsence[];
  payroll: StaffPayrollEntry[];
  contracts: StaffContractRow[];
}
/** cover: 'covered' = own lesson given by a substitute (other_name), 'gave' = covered for other_name; absent = inside an own absence */
export interface StaffSession {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  status: string;
  kind: string;
  class_name: string;
  cover?: 'covered' | 'gave' | null;
  other_name?: string | null;
  absent?: boolean;
}
export interface StaffAbsenceSession {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  status: string;
  class_name: string;
  substitute_name: string | null;
}
export interface StaffAbsence {
  id: string;
  date_from: string;
  date_to: string;
  start_time: string | null;
  end_time: string | null;
  reason: string | null;
  created_at: string;
  upcoming: boolean;
  sessions: StaffAbsenceSession[];
}

/** Sessions an absence hits: covered by a substitute, cancelled, or still without cover. */
export function absenceCover(a: Pick<StaffAbsence, 'sessions'>): { total: number; covered: number; cancelled: number; open: number } {
  let covered = 0;
  let cancelled = 0;
  for (const s of a.sessions) {
    if (s.status === 'cancelled') cancelled++;
    else if (s.substitute_name) covered++;
  }
  return { total: a.sessions.length, covered, cancelled, open: a.sessions.length - covered - cancelled };
}

export async function getStaffDetail(membershipId: string): Promise<StaffDetail> {
  return unwrap(await supabase.rpc('staff_detail', { p_membership: membershipId })) as never;
}

// ---- contracts ---------------------------------------------------------------------------------
export const CONTRACT_PLACEHOLDERS = [
  'employee_name', 'job_title', 'role', 'contract_type', 'start_date', 'end_date', 'work_time', 'weekly_hours', 'work_schedule', 'pay',
  'centre_name', 'centre_city', 'centre_address', 'centre_phone', 'owner_name', 'employee_phone', 'employee_email', 'today',
] as const;

export interface ContractTemplate {
  title: string;
  body: string;
  is_default: boolean;
  updated_at: string | null;
}
export async function getContractTemplate(centreId: string): Promise<ContractTemplate> {
  return unwrap(await supabase.rpc('staff_contract_template', { p_centre: centreId, p_lang: uiLanguage() })) as never;
}
/** body null = back to the standard template */
export async function saveContractTemplate(centreId: string, title: string, body: string | null): Promise<void> {
  unwrap(await supabase.rpc('save_staff_contract_template', { p_centre: centreId, p_title: title, p_body: body as string }));
}
export async function contractDraft(membershipId: string): Promise<{ title: string; body: string }> {
  return unwrap(await supabase.rpc('staff_contract_draft', { p_membership: membershipId, p_lang: uiLanguage() })) as never;
}
export interface StaffContract extends StaffContractRow {
  body: string;
  membership_id: string;
  profile_id: string;
  centre_id: string;
}
export async function getContract(id: string): Promise<StaffContract> {
  return unwrap(await supabase.from('staff_contracts').select('*').eq('id', id).is('deleted_at', null).single()) as never;
}
export async function listMyContracts(): Promise<(StaffContractRow & { centre: { name: string } | null })[]> {
  const { data: me } = await supabase.rpc('my_context');
  const pid = (me as { profile?: { id: string } } | null)?.profile?.id;
  if (!pid) return [];
  return unwrap(
    await supabase.from('staff_contracts').select('id, title, status, signed_on, created_at, updated_at, centre:centres(name)').eq('profile_id', pid).eq('status', 'signed').is('deleted_at', null).order('signed_on', { ascending: false }),
  ) as never;
}
export async function saveContract(p: { id: string | null; membershipId: string | null; title: string; body: string; sign?: boolean; signedOn?: string | null }): Promise<string> {
  return unwrap(
    await supabase.rpc('save_staff_contract', {
      p_id: p.id as string,
      p_membership: p.membershipId as string,
      p_title: p.title,
      p_body: p.body,
      p_sign: !!p.sign,
      p_signed_on: (p.signedOn || undefined) as string,
    }),
  ) as string;
}
export async function deleteContract(id: string): Promise<void> {
  unwrap(await supabase.rpc('delete_staff_contract', { p_id: id }));
}
export function contractPdf(id: string) {
  return callFunction<{ url: string }>('generate-contract', { contract_id: id, lang: uiLanguage() });
}

// ---- profile pictures --------------------------------------------------------------------------
/** Compresses, uploads to avatars/<profile>/<random>.jpg and sets it on the profile; returns the path. */
export async function uploadAvatar(profileId: string, uri: string): Promise<string> {
  let src = uri;
  try {
    src = await compressImage(uri, 512);
  } catch {
    /* keep the original if manipulation is unavailable */
  }
  const body = await (await fetch(src)).arrayBuffer();
  const path = `${profileId}/${randomId()}.jpg`;
  const { error } = await supabase.storage.from('avatars').upload(path, body, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new Error(error.message);
  return unwrap(await supabase.rpc('set_avatar', { p_profile: profileId, p_path: path })) as string;
}
export async function removeAvatar(profileId: string): Promise<void> {
  unwrap(await supabase.rpc('set_avatar', { p_profile: profileId, p_path: null as unknown as string }));
}
