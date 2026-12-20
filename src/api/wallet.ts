import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

// Centre balance (one platform merchant account at Moala, a ledger per centre), payouts and online fee payments.

export type Operator = 'mtn' | 'orange';
export type PayoutKind = 'withdrawal' | 'salary' | 'staff_payment';
export type PayoutStatus = 'processing' | 'paid' | 'failed' | 'review';
export type WalletEntryKind =
  | 'fee_online'
  | 'collect_fee'
  | 'pass_commission'
  | 'withdrawal'
  | 'salary'
  | 'staff_payment'
  | 'payout_fee'
  | 'payout_reversal'
  | 'adjustment';

export interface PayoutAccount {
  id: string;
  phone: string;
  operator: Operator;
  holder_name: string;
  verified_name: string | null;
  active_from: string;
  active: boolean;
}
export interface WalletEntry {
  id: string;
  kind: WalletEntryKind;
  amount: number;
  note: string | null;
  created_at: string;
  student: string | null;
  recipient: string | null;
}
export interface Payout {
  id: string;
  kind: PayoutKind;
  amount: number;
  fee: number;
  phone: string;
  operator: Operator;
  recipient_name: string | null;
  recipient: string | null;
  reason: string | null;
  status: PayoutStatus;
  error: string | null;
  created_at: string;
  paid_at: string | null;
  payroll_entry_id: string | null;
}
export interface WalletSummary {
  balance: number;
  open_payouts: number;
  month_in: number;
  month_out: number;
  online_payments: boolean;
  limits: { min: number; max: number; daily: number; used_today: number; fee_fixed: number; fee_percent: number; collect_fee_percent: number };
  accounts: PayoutAccount[];
  entries: WalletEntry[];
  payouts: Payout[];
}
export interface PayableStaff {
  profile_id: string;
  name: string;
  phone: string | null;
  roles: string[];
}

export async function getWallet(centreId: string): Promise<WalletSummary> {
  return unwrap(await supabase.rpc('wallet_summary', { p_centre: centreId })) as unknown as WalletSummary;
}
export async function listPayableStaff(centreId: string): Promise<PayableStaff[]> {
  return unwrap(await supabase.rpc('payable_staff', { p_centre: centreId })) as unknown as PayableStaff[];
}
export async function addPayoutAccount(centreId: string, phone: string, operator: Operator, holderName: string, verifiedName?: string | null) {
  return unwrap(
    await supabase.rpc('add_payout_account', {
      p_centre: centreId,
      p_phone: phone,
      p_operator: operator,
      p_holder_name: holderName,
      p_verified_name: verifiedName ?? undefined,
    }),
  ) as unknown as { id: string; phone: string; active_from: string };
}
export async function removePayoutAccount(id: string) {
  unwrap(await supabase.rpc('remove_payout_account', { p_id: id }));
}
export async function markPayrollPaid(entryId: string, method: 'cash' | 'bank' | 'other', reference?: string) {
  return unwrap(await supabase.rpc('mark_payroll_paid', { p_entry: entryId, p_method: method, p_reference: reference || undefined }));
}

export function lookupPayoutName(centreId: string, phone: string, operator?: Operator) {
  return callFunction<{ phone: string; operator: Operator; name: string | null }>('payouts', { action: 'lookup', centre_id: centreId, phone, operator });
}
export interface PayoutRequest {
  kind: PayoutKind;
  amount?: number;
  phone?: string;
  operator?: Operator;
  payroll_entry_id?: string;
  recipient_id?: string;
  payout_account_id?: string;
  reason?: string;
  recipient_name?: string;
}
export interface PayoutResult {
  payout_id: string;
  status: PayoutStatus;
  amount: number;
  fee: number;
  phone: string;
  operator: Operator;
  recipient_name: string | null;
  balance_after: number;
  warning?: string;
}
export function requestPayout(centreId: string, req: PayoutRequest) {
  return callFunction<PayoutResult>('payouts', { action: 'request', centre_id: centreId, ...req });
}
export function payoutStatus(payoutId: string) {
  return callFunction<{ id: string; status: PayoutStatus; error: string | null }>('payouts', { action: 'status', payout_id: payoutId });
}

/** Fee for a payout, same formula as app.payout_fee (fixed + percent rounded up). */
export function payoutFee(amount: number, limits: Pick<WalletSummary['limits'], 'fee_fixed' | 'fee_percent'>): number {
  if (!amount || amount <= 0) return 0;
  return limits.fee_fixed + Math.ceil((amount * Number(limits.fee_percent)) / 100);
}

/** Client-side checks before a payout is sent (the server checks again). Returns an i18n key or null. */
export function validatePayout(amount: number, s: Pick<WalletSummary, 'balance' | 'limits'>): string | null {
  if (!Number.isInteger(amount) || amount <= 0) return 'wallet.errors.amount';
  if (amount < s.limits.min) return 'wallet.errors.min';
  if (amount > s.limits.max) return 'wallet.errors.max';
  if (amount + payoutFee(amount, s.limits) > s.balance) return 'wallet.errors.balance';
  if (s.limits.used_today + amount > s.limits.daily) return 'wallet.errors.daily';
  return null;
}

/** Maps a server message to an i18n key (fallback: show the message). */
export function payoutErrorKey(message: string): string | null {
  if (/insufficient balance/i.test(message)) return 'wallet.errors.balance';
  if (/daily payout limit/i.test(message)) return 'wallet.errors.daily';
  if (/below minimum/i.test(message)) return 'wallet.errors.min';
  if (/above maximum/i.test(message)) return 'wallet.errors.max';
  if (/usable from/i.test(message)) return 'wallet.errors.account_hold';
  if (/already paid|already exists/i.test(message)) return 'wallet.errors.already_paid';
  if (/invalid phone/i.test(message)) return 'wallet.errors.phone';
  return null;
}

// ---- online fee payment (student / guardian) ---------------------------------------------------
export interface OnlinePaymentInfo {
  enabled: boolean;
  balance: number;
  phone: string | null;
  pending: { checkout_id: string; amount: number; created_at: string } | null;
  recent: { checkout_id: string; amount: number; status: string; created_at: string }[];
}
export async function getOnlinePaymentInfo(studentId: string, centreId: string): Promise<OnlinePaymentInfo> {
  return unwrap(await supabase.rpc('online_payment_info', { p_student: studentId, p_centre: centreId })) as unknown as OnlinePaymentInfo;
}
export function startFeeCheckout(input: { studentId: string; centreId: string; amount: number; phone: string; method: 'momo' | 'orange' }) {
  return callFunction<{ checkout_id: string; amount: number; status: string; instructions?: string; redirect_url: string | null }>('fee-checkout', {
    action: 'start',
    student_id: input.studentId,
    centre_id: input.centreId,
    amount: input.amount,
    phone: input.phone,
    method: input.method,
  });
}
export interface FeeCheckoutStatus {
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  amount: number;
  receipt_number: string | null;
  balance: number | null;
}
export function feeCheckoutStatus(checkoutId: string) {
  return callFunction<FeeCheckoutStatus>('fee-checkout', { action: 'status', checkout_id: checkoutId });
}
/** Polls until the provider answered or the time is up (the payer confirms on the phone). */
export async function waitForFeeCheckout(checkoutId: string, opts: { intervalMs?: number; timeoutMs?: number } = {}): Promise<FeeCheckoutStatus> {
  const interval = opts.intervalMs ?? 3000;
  const until = Date.now() + (opts.timeoutMs ?? 180_000);
  for (;;) {
    const s = await feeCheckoutStatus(checkoutId);
    if (s.status !== 'pending' || Date.now() > until) return s;
    await new Promise((r) => setTimeout(r, interval));
  }
}

// ---- platform ----------------------------------------------------------------------------------
export interface PlatformWallets {
  total: number;
  open_payouts: number;
  review: { id: string; centre: string; amount: number; phone: string; kind: PayoutKind; created_at: string; error: string | null }[];
  centres: { centre_id: string; name: string; balance: number }[];
}
export async function getPlatformWallets(): Promise<PlatformWallets> {
  return unwrap(await supabase.rpc('platform_wallets')) as unknown as PlatformWallets;
}
export function providerBalance() {
  return callFunction<{ provider: string; balance: number | null; owed: number; open_payouts: number }>('payouts', { action: 'provider_balance' });
}
export async function resolvePayoutReview(payoutId: string, paid: boolean, reason: string) {
  return unwrap(await supabase.rpc('resolve_payout_review', { p_payout: payoutId, p_paid: paid, p_reason: reason }));
}
