import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

// ---- restore -------------------------------------------------------------------------------------
export interface BinCount {
  table: string;
  count: number;
}
export interface DeletedRow {
  id: string;
  deleted_at: string;
  label: string | null;
  deleted_by: string | null;
}
export const BIN_PAGE = 50;
export async function restoreSummary(centreId: string): Promise<BinCount[]> {
  return unwrap(await supabase.rpc('restore_summary', { p_centre: centreId })) as unknown as BinCount[];
}
export async function listDeleted(table: string, centreId: string, page = 0): Promise<DeletedRow[]> {
  return unwrap(
    await supabase.rpc('list_deleted_labeled', { p_table: table, p_centre: centreId, p_limit: BIN_PAGE, p_offset: page * BIN_PAGE }),
  ) as unknown as DeletedRow[];
}
export async function restoreRow(table: string, id: string, reason: string) {
  unwrap(await supabase.rpc('restore_with_reason', { p_table: table, p_id: id, p_reason: reason.trim() }));
}

// ---- transfer ------------------------------------------------------------------------------------
export interface TransferTarget {
  id: string;
  name: string;
  city: string | null;
  classes: { id: string; name: string }[];
}
export async function transferTargets(fromCentre: string): Promise<TransferTarget[]> {
  return unwrap(await supabase.rpc('transfer_targets', { p_from: fromCentre })) as unknown as TransferTarget[];
}
export async function transferStudent(studentId: string, from: string, to: string, reason: string, classId?: string) {
  return unwrap(
    await supabase.rpc('transfer_student', { p_student: studentId, p_from: from, p_to: to, p_reason: reason.trim(), p_class: classId || undefined }),
  ) as unknown as { id: string; closed_enrolments: number; enrolment_id: string | null; open_balance: number };
}

// ---- network sharing -----------------------------------------------------------------------------
export type ShareWhat = 'fee_plans' | 'templates';
export interface ShareResult {
  applied: boolean;
  targets: { centre_id: string; centre: string; new: number; replaced: number; unmatched: string[] }[];
}
export async function networkShare(org: string, source: string, what: ShareWhat, targets: string[], apply = false, reason?: string): Promise<ShareResult> {
  return unwrap(
    await supabase.rpc('network_share', {
      p_org: org,
      p_source: source,
      p_what: what,
      p_targets: targets,
      p_apply: apply,
      p_reason: reason?.trim() || undefined,
    }),
  ) as unknown as ShareResult;
}

// ---- plan payment --------------------------------------------------------------------------------
export const PLAN_MONTHS = [1, 3, 6, 12] as const;
export type PlanMonths = (typeof PLAN_MONTHS)[number];
export interface PaidPlan {
  id: string;
  code: string;
  name: string;
  price_month: number;
}
export async function paidPlans(): Promise<PaidPlan[]> {
  return unwrap(await supabase.from('plans').select('id, code, name, price_month').gt('price_month', 0).order('sort')) as unknown as PaidPlan[];
}
export interface CheckoutStart {
  checkout_id: string;
  amount: number;
  plan: string;
  months: number;
  provider: string;
  status: string;
  instructions?: string;
  /** hosted payment page (CinetPay); absent for USSD-push providers */
  redirect_url?: string | null;
}
export async function startPlanCheckout(centreId: string, planId: string, months: PlanMonths, phone?: string): Promise<CheckoutStart> {
  return callFunction<CheckoutStart>('plan-checkout', { action: 'start', centre_id: centreId, plan_id: planId, months, phone: phone?.trim() || undefined });
}
export async function planCheckoutStatus(checkoutId: string): Promise<{ status: string; amount: number; months: number; plan_until: string | null }> {
  return callFunction('plan-checkout', { action: 'status', checkout_id: checkoutId });
}

/** Wait for the provider's confirmation (the payer confirms on the phone: up to about two minutes). */
export async function waitForCheckout(checkoutId: string, tries = 80, delayMs = 1500, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))) {
  for (let i = 0; i < tries; i++) {
    const s = await planCheckoutStatus(checkoutId);
    if (s.status !== 'pending') return s;
    await sleep(delayMs);
  }
  return { status: 'pending', amount: 0, months: 0, plan_until: null };
}
