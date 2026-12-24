import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

// Tarife je Zentrum: plans with features and limits, term per centre, subscription payments.

export const FEATURE_KEYS = ['books', 'ai_teacher', 'payroll', 'stats', 'network', 'import'] as const;
export type PlanFeature = (typeof FEATURE_KEYS)[number];
export const LIMIT_KEYS = ['max_students', 'max_staff', 'max_teachers', 'max_classes'] as const;
export type PlanLimit = (typeof LIMIT_KEYS)[number];
export const SUBSCRIPTION_METHODS = ['cash', 'momo', 'orange', 'bank', 'other'] as const;

export type FeatureMap = Partial<Record<PlanFeature, boolean>>;
export type LimitMap = Partial<Record<PlanLimit, number>>;

export interface PlanSummary {
  code: string;
  name: string;
  price_month: number;
  features: FeatureMap;
  limits: LimitMap;
  description: string | null;
}
export interface SubscriptionPayment {
  id: string;
  plan: string;
  months: number;
  amount: number;
  method: string;
  reference: string | null;
  period_start: string;
  period_end: string;
  created_at: string;
}
export interface MyPlan {
  plan: { id: string; code: string; name: string; price_month: number; description: string | null };
  assigned_plan: { id: string; code: string; name: string } | null;
  plan_until: string | null;
  expired: boolean;
  days_left: number | null;
  features: FeatureMap;
  limits: Record<PlanLimit, number | null>;
  usage: { students: number; staff: number; teachers: number; classes: number };
  plans: PlanSummary[];
  payments: SubscriptionPayment[];
}
export interface AdminPlan extends PlanSummary {
  id: string;
  /** modules switched when the plan is assigned (missing key = left as it is) */
  modules?: Record<string, boolean>;
  is_default: boolean;
  sort: number;
  active: boolean;
  centres: number;
  updated_at: string;
}
export interface SubscriptionCentre {
  centre_id: string;
  name: string;
  city: string;
  status: 'active' | 'suspended';
  plan: { id: string; code: string; name: string; price_month: number } | null;
  effective_plan: string;
  plan_until: string | null;
  days_left: number | null;
  feature_overrides: FeatureMap;
  last_payment: { amount: number; period_end: string; created_at: string } | null;
}
export interface Subscriptions {
  centres: SubscriptionCentre[];
  totals: { mrr: number; received_month: number; expiring_14d: number; expired: number };
}
export interface PlanInput {
  id?: string;
  code?: string;
  name: string;
  description?: string | null;
  price_month: number;
  features: FeatureMap;
  limits: LimitMap;
  modules?: Record<string, boolean>;
  active?: boolean;
  is_default?: boolean;
  sort?: number;
}

const rpc = async <T>(fn: string, args?: Record<string, unknown>): Promise<T> => unwrap(await supabase.rpc(fn as never, args as never)) as unknown as T;

export const myPlan = (centreId: string) => rpc<MyPlan>('my_plan', { p_centre: centreId });
export const adminPlans = () => rpc<AdminPlan[]>('admin_plans');
export const adminSavePlan = (p: PlanInput) => rpc<string>('admin_save_plan', { p });
export const adminSetCentrePlan = (centreId: string, planId: string, until: string | null, overrides: FeatureMap | null) =>
  rpc<void>('admin_set_centre_plan', { p_centre: centreId, p_plan: planId, p_until: until, p_overrides: overrides });
export const adminRecordSubscription = (
  centreId: string,
  planId: string,
  p: { months: number; amount: number; method: string; reference?: string; note?: string },
) =>
  rpc<{ id: string; period_start: string; period_end: string }>('admin_record_subscription', {
    p_centre: centreId,
    p_plan: planId,
    p_months: p.months,
    p_amount: p.amount,
    p_method: p.method,
    p_reference: p.reference?.trim() || null,
    p_note: p.note?.trim() || null,
  });
export const adminDeletePlan = (planId: string, moveTo: string | null) => rpc<number>('admin_delete_plan', { p_plan: planId, p_move_to: moveTo });
export const adminSubscriptions = () => rpc<Subscriptions>('admin_subscriptions');

/** Features switched on in a plan's map, in the fixed display order. */
export function enabledFeatures(map: FeatureMap | null | undefined): PlanFeature[] {
  return FEATURE_KEYS.filter((k) => map?.[k] === true);
}

/** Term state for a chip: open-ended, ok, soon (≤14 days) or expired. */
export function termState(daysLeft: number | null | undefined): 'open' | 'ok' | 'soon' | 'expired' {
  if (daysLeft == null) return 'open';
  if (daysLeft < 0) return 'expired';
  return daysLeft <= 14 ? 'soon' : 'ok';
}

export const TERM_COLORS: Record<ReturnType<typeof termState>, string> = { open: '#0F9D58', ok: '#0F9D58', soon: '#F9A825', expired: '#C62828' };

/** Limits form: empty string = unlimited; only whole numbers ≥ 0 are kept. */
export function parseLimits(input: Partial<Record<PlanLimit, string>>): LimitMap {
  const out: LimitMap = {};
  for (const k of LIMIT_KEYS) {
    const v = (input[k] ?? '').trim();
    if (/^\d+$/.test(v)) out[k] = Number(v);
  }
  return out;
}

/** Usage count that belongs to a limit key. */
export const LIMIT_USAGE: Record<PlanLimit, keyof MyPlan['usage']> = { max_students: 'students', max_staff: 'staff', max_teachers: 'teachers', max_classes: 'classes' };

/** Usage ratio 0..1 for a progress bar; null when unlimited. */
export function usageRatio(used: number, limit: number | null | undefined): number | null {
  if (limit == null || limit <= 0) return null;
  return Math.min(1, used / limit);
}
