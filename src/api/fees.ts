/**
 * Fee plans, instalments, non-payment policy, payments with allocation and the till (P2-1).
 * Pure helpers (validation, previews, offline keys) are unit-tested; the server stays the authority.
 */
import { callFunction } from "@/lib/functions";
import { supabase } from "@/lib/supabase";
import { unwrap } from "@/lib/useAsync";
import type { PaymentMethod } from "./types";
import { uiLanguage } from "@/i18n";
import { parseDateInput } from "@/lib/format";

export type FeeScheme =
  | "single"
  | "instalments"
  | "monthly"
  | "hourly"
  | "package"
  | "free";
export const FEE_SCHEMES: FeeScheme[] = [
  "single",
  "instalments",
  "monthly",
  "hourly",
  "package",
  "free",
];
export type BookMode = "none" | "included" | "separate";

export interface Instalment {
  label?: string;
  amount: number;
  /** absolute date (YYYY-MM-DD) … */
  due_date?: string;
  /** … or days after the course start */
  due_days?: number;
}
export interface Discount {
  code: string;
  label: string;
  pct?: number;
  amount?: number;
}
export interface FeePlan {
  id?: string;
  level_id: string | null;
  level?: string | null;
  name: string;
  scheme: FeeScheme;
  registration_fee: number;
  instalments: Instalment[];
  monthly_amount?: number | null;
  months?: number | null;
  hourly_rate?: number | null;
  hours?: number | null;
  package_level_ids: string[];
  package_levels?: string[];
  book_mode: BookMode;
  book_fee: number;
  discounts: Discount[];
  is_default: boolean;
  active: boolean;
  total?: number;
}

export const emptyPlan = (scheme: FeeScheme = "single"): FeePlan => ({
  level_id: null,
  name: "",
  scheme,
  registration_fee: 0,
  instalments:
    scheme === "instalments"
      ? [
          { amount: 0, due_days: 0 },
          { amount: 0, due_days: 30 },
        ]
      : [{ amount: 0, due_days: 0 }],
  monthly_amount: scheme === "monthly" ? 0 : null,
  months: scheme === "monthly" ? 3 : null,
  hourly_rate: scheme === "hourly" ? 0 : null,
  hours: null,
  package_level_ids: [],
  book_mode: "none",
  book_fee: 0,
  discounts: [],
  is_default: true,
  active: true,
});

/** Same rules as `save_fee_plan`: returns an i18n key of the first problem, or null. */
export function validatePlan(p: FeePlan): string | null {
  if (!p.name.trim()) return "fees.errors.name";
  const lines = p.instalments ?? [];
  if (
    lines.some(
      (l) => !(l.amount >= 0) || (l.due_date == null) === (l.due_days == null),
    )
  )
    return "fees.errors.line";
  if ((p.scheme === "single" || p.scheme === "package") && lines.length !== 1)
    return "fees.errors.one_line";
  if (p.scheme === "instalments" && lines.length < 2)
    return "fees.errors.two_lines";
  if (
    p.scheme === "monthly" &&
    (!(Number(p.monthly_amount) >= 0) || !(Number(p.months) >= 1))
  )
    return "fees.errors.monthly";
  if (p.scheme === "hourly" && !(Number(p.hourly_rate) >= 0))
    return "fees.errors.hourly";
  if (
    p.scheme === "package" &&
    (!p.level_id || p.package_level_ids.length === 0)
  )
    return "fees.errors.package";
  if (
    p.discounts.some(
      (d) =>
        !/^[a-z0-9_]{2,30}$/.test(d.code) ||
        (d.pct ?? 0) < 0 ||
        (d.pct ?? 0) > 100 ||
        (d.amount ?? 0) < 0,
    )
  )
    return "fees.errors.discount";
  return null;
}

/** "30" → 30 days after the course start; "2027-01-15" → fixed date. */
export function parseDue(v: string): { due_days?: number; due_date?: string } {
  const s = v.trim();
  const date = parseDateInput(s); // 31-12-2026 (as shown) or 2026-12-31
  if (date) return { due_date: date };
  return { due_days: Number(s.replace(/[^\d-]/g, "")) || 0 };
}

/** Total a student pays under the plan (registration + book if separate + course lines). */
export function planTotal(p: FeePlan, levelHours?: number | null): number {
  const book = p.book_mode === "separate" ? p.book_fee : 0;
  const course =
    p.scheme === "monthly"
      ? (p.monthly_amount ?? 0) * (p.months ?? 0)
      : p.scheme === "hourly"
        ? (p.hourly_rate ?? 0) * (p.hours ?? levelHours ?? 0)
        : p.scheme === "free"
          ? 0
          : p.instalments.reduce((s, l) => s + (Number(l.amount) || 0), 0);
  return p.registration_fee + book + course;
}

/** Preview of the lines a plan creates for a course start (forward-only: applies to new enrolments). */
export function previewLines(
  p: FeePlan,
  courseStart: string,
  today = new Date().toISOString().slice(0, 10),
): { label: string; amount: number; due: string }[] {
  const start = courseStart > today ? courseStart : today;
  const add = (d: string, days: number) => {
    const x = new Date(`${d}T00:00:00Z`);
    x.setUTCDate(x.getUTCDate() + days);
    return x.toISOString().slice(0, 10);
  };
  const addMonths = (d: string, m: number) => {
    const x = new Date(`${d}T00:00:00Z`);
    x.setUTCMonth(x.getUTCMonth() + m);
    return x.toISOString().slice(0, 10);
  };
  const out: { label: string; amount: number; due: string }[] = [];
  if (p.registration_fee > 0)
    out.push({ label: "registration", amount: p.registration_fee, due: today });
  if (p.book_mode === "separate" && p.book_fee > 0)
    out.push({ label: "book", amount: p.book_fee, due: start });
  if (p.scheme === "monthly")
    for (let k = 0; k < (p.months ?? 0); k++)
      out.push({
        label: `month ${k + 1}`,
        amount: p.monthly_amount ?? 0,
        due: addMonths(start, k),
      });
  else if (p.scheme === "hourly")
    out.push({
      label: "hours",
      amount: (p.hourly_rate ?? 0) * (p.hours ?? 0),
      due: add(start, p.instalments[0]?.due_days ?? 0),
    });
  else if (p.scheme !== "free")
    p.instalments.forEach((l, i) =>
      out.push({
        label: l.label || `${i + 1}`,
        amount: l.amount,
        due: l.due_date ?? add(start, l.due_days ?? 0),
      }),
    );
  return out;
}

export async function listFeePlans(centreId: string): Promise<FeePlan[]> {
  return (unwrap(
    await supabase.rpc("list_fee_plans", { p_centre: centreId }),
  ) ?? []) as unknown as FeePlan[];
}
export async function saveFeePlan(
  centreId: string,
  plan: FeePlan,
): Promise<string> {
  const { id, level, total, package_levels, ...rest } = plan;
  void level;
  void total;
  void package_levels;
  return unwrap(
    await supabase.rpc("save_fee_plan", {
      p_centre: centreId,
      p_plan: rest as never,
      p_id: id ?? undefined,
    }),
  ) as string;
}
export async function deleteFeePlan(id: string) {
  unwrap(await supabase.rpc("soft_delete", { p_table: "fee_plans", p_id: id }));
}
export interface PlanOverrides {
  discount_code?: string;
  discount_pct?: number;
  discount_amount?: number;
  free?: boolean;
}
export async function applyFeePlan(
  enrolmentId: string,
  planId: string,
  overrides: PlanOverrides = {},
  reason?: string,
) {
  return unwrap(
    await supabase.rpc("apply_fee_plan", {
      p_enrolment: enrolmentId,
      p_plan: planId,
      p_overrides: overrides as never,
      p_reason: reason,
    }),
  ) as { fees: string[]; total: number };
}
export async function adjustFee(
  feeId: string,
  reason: string,
  amount?: number,
  dueDate?: string,
) {
  return unwrap(
    await supabase.rpc("adjust_fee", {
      p_fee: feeId,
      p_amount: amount,
      p_due_date: dueDate,
      p_reason: reason,
    }),
  );
}

export interface StudentFee {
  fee_id: string;
  type: string;
  label: string | null;
  amount: number;
  paid: number;
  balance: number;
  due_date: string;
  status: "paid" | "partial" | "unpaid";
  overdue: boolean;
  days_late: number;
  instalment_no: number | null;
  original_amount: number | null;
  adjust_reason: string | null;
  enrolment_id: string | null;
  class: string | null;
}
export interface StudentFees {
  fees: StudentFee[];
  balance: number;
  overdue_amount: number;
  next_due: {
    fee_id: string;
    label: string | null;
    balance: number;
    due_date: string;
  } | null;
  block: {
    id: string;
    scopes: string[];
    reason: string;
    blocked_at: string;
    auto: boolean;
  } | null;
  exempt_until: string | null;
  policy: PaymentPolicy;
}
export async function getStudentFees(
  studentId: string,
  centreId: string,
): Promise<StudentFees> {
  return unwrap(
    await supabase.rpc("student_fees", {
      p_student: studentId,
      p_centre: centreId,
    }),
  ) as unknown as StudentFees;
}

export interface CollectPayment {
  studentId: string;
  centreId: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  note?: string;
  feeIds?: string[];
  /** idempotency key, created once on the device when the payment is taken */
  clientKey: string;
  /** when the money was taken (may be earlier than the sync) */
  capturedAt: string;
}
export interface CollectResult {
  batch_id: string;
  payment_id: string;
  receipt_number: string;
  duplicate: boolean;
  balance_after: number;
  allocations: { fee_id: string; amount: number }[];
}
export function newClientKey(now = Date.now(), rnd = Math.random): string {
  return `pay-${now.toString(36)}-${Math.floor(rnd() * 36 ** 8)
    .toString(36)
    .padStart(8, "0")}`;
}
export async function recordStudentPayment(
  p: CollectPayment,
): Promise<CollectResult> {
  return unwrap(
    await supabase.rpc("record_student_payment", {
      p_student: p.studentId,
      p_centre: p.centreId,
      p_amount: p.amount,
      p_method: p.method,
      p_reference: p.reference || undefined,
      p_note: p.note || undefined,
      p_fee_ids: p.feeIds?.length ? p.feeIds : undefined,
      p_client_key: p.clientKey,
      p_captured_at: p.capturedAt,
    }),
  ) as unknown as CollectResult;
}

/** Same order as the server: chosen fees first, otherwise the oldest due date first. */
export function allocate(
  fees: Pick<StudentFee, "fee_id" | "balance" | "due_date" | "instalment_no">[],
  amount: number,
  chosen?: string[],
) {
  const open = fees
    .filter(
      (f) => f.balance > 0 && (!chosen?.length || chosen.includes(f.fee_id)),
    )
    .sort((a, b) =>
      chosen?.length
        ? chosen.indexOf(a.fee_id) - chosen.indexOf(b.fee_id)
        : a.due_date.localeCompare(b.due_date) ||
          (a.instalment_no ?? -1) - (b.instalment_no ?? -1),
    );
  let left = amount;
  const out: { fee_id: string; amount: number }[] = [];
  for (const f of open) {
    if (left <= 0) break;
    const take = Math.min(left, f.balance);
    out.push({ fee_id: f.fee_id, amount: take });
    left -= take;
  }
  return { allocations: out, rest: left };
}

export interface PaymentPolicy {
  remind_before_days: number;
  remind_on_due: boolean;
  overdue_notice: boolean;
  block_after_days: number | null;
  block_scopes: ("app" | "pass" | "certificate")[];
  /** fees of a level fall due at the latest N days before the course ends (null = no rule) */
  level_deadline_days?: number | null;
  /** certificate and next level only when the level is paid */
  level_paid_required?: boolean;
}
export async function setPaymentPolicy(
  centreId: string,
  policy: Partial<PaymentPolicy>,
): Promise<PaymentPolicy> {
  return unwrap(
    await supabase.rpc("set_payment_policy", {
      p_centre: centreId,
      p_policy: policy as never,
    }),
  ) as unknown as PaymentPolicy;
}
export async function getPaymentPolicy(
  centreId: string,
): Promise<PaymentPolicy> {
  return (
    unwrap(
      await supabase
        .from("centres")
        .select("payment_policy")
        .eq("id", centreId)
        .single(),
    ) as { payment_policy: PaymentPolicy }
  ).payment_policy;
}
export async function setPaymentBlock(
  studentId: string,
  centreId: string,
  blocked: boolean,
  reason: string,
  exemptUntil?: string,
) {
  return unwrap(
    await supabase.rpc("set_payment_block", {
      p_student: studentId,
      p_centre: centreId,
      p_blocked: blocked,
      p_reason: reason,
      p_exempt_until: exemptUntil,
    }),
  );
}

export interface OverdueClass {
  class_id: string;
  class: string;
  level: string;
  students: number;
  overdue_amount: number;
}
export interface FinanceMonth {
  month: string;
  expected: number;
  expected_paid: number;
  collected: number;
  overdue_total: number;
  overdue_by_class: OverdueClass[];
  blocked_students: number;
}
export async function getFinanceMonth(
  centreId: string,
  month?: string,
): Promise<FinanceMonth> {
  return unwrap(
    await supabase.rpc("finance_month", { p_centre: centreId, p_month: month }),
  ) as unknown as FinanceMonth;
}
export interface OverdueStudent {
  student_id: string;
  full_name: string;
  phone: string | null;
  overdue_amount: number;
  instalments: number;
  days_late: number;
  blocked: boolean;
  whatsapp_url: string | null;
}
export async function getOverdueStudents(
  centreId: string,
  classId?: string,
): Promise<OverdueStudent[]> {
  return unwrap(
    await supabase.rpc("overdue_students", {
      p_centre: centreId,
      p_class: classId,
    }),
  ) as unknown as OverdueStudent[];
}

export interface TillStaff {
  staff_id: string;
  name: string | null;
  count: number;
  total: number;
  cash: number;
  by_method: Record<string, number>;
  closing: {
    counted_cash: number;
    expected_cash: number;
    difference: number;
    note: string | null;
    at: string;
  } | null;
}
export async function getTillReport(
  centreId: string,
  day?: string,
): Promise<{ day: string; staff: TillStaff[] }> {
  return unwrap(
    await supabase.rpc("till_report", { p_centre: centreId, p_day: day }),
  ) as unknown as { day: string; staff: TillStaff[] };
}
export async function closeTill(
  centreId: string,
  counted: number,
  note?: string,
) {
  return unwrap(
    await supabase.rpc("close_till", {
      p_centre: centreId,
      p_counted_cash: counted,
      p_note: note,
    }),
  ) as unknown as {
    expected_cash: number;
    counted_cash: number;
    difference: number;
  };
}

export async function receiptShare(
  paymentId: string,
): Promise<{
  url: string;
  number: string;
  whatsapp_url: string | null;
  share_text: string | null;
}> {
  return callFunction("generate-receipt", { payment_id: paymentId, lang: uiLanguage() });
}

/** Server error → i18n key for the payment screens. */
export function feeErrorKey(message: string): string {
  if (/exceeds balance/.test(message)) return "fees.errors.exceeds";
  if (/nothing to pay/.test(message)) return "fees.errors.nothing";
  if (/reference required/.test(message))
    return "payment.errors.reference_required";
  if (/reason required/.test(message)) return "fees.errors.reason";
  if (/client key already used/.test(message)) return "fees.errors.key_reuse";
  if (/payment_blocked/.test(message)) return "fees.blocked";
  if (/due_after_level_deadline/.test(message)) return "errors.due_after_level_deadline";
  if (/level_fees_open/.test(message)) return "errors.level_fees_open";
  return "common.error";
}
