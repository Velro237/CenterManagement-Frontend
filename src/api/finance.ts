import { PAGE_SIZE } from '@/config';
import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { FeeBalance, FrontDeskDashboard, OverdueRow, OwnerDashboard, PaymentMethod, PaymentRow } from './types';
import { uiLanguage } from '@/i18n';

export async function getOwnerDashboard(centreId: string): Promise<OwnerDashboard> {
  return unwrap(await supabase.rpc('owner_dashboard', { p_centre: centreId })) as unknown as OwnerDashboard;
}

export async function getFrontDeskDashboard(centreId: string): Promise<FrontDeskDashboard> {
  return unwrap(await supabase.rpc('front_desk_dashboard', { p_centre: centreId })) as unknown as FrontDeskDashboard;
}

export async function getOverdueList(centreId: string): Promise<OverdueRow[]> {
  return unwrap(await supabase.rpc('overdue_list', { p_centre: centreId })) as unknown as OverdueRow[];
}

export async function listPayments(centreId: string, page = 0): Promise<PaymentRow[]> {
  return unwrap(
    await supabase
      .from('payments')
      .select('id, amount, method, reference, paid_at, provider_status, purpose, fee_id, student_id, student:profiles!payments_student_id_fkey(full_name), fee:fees(label, type), receipt:receipts(id, number, pdf_path)')
      .eq('centre_id', centreId)
      .order('paid_at', { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1),
  ) as unknown as PaymentRow[];
}

export async function getFee(feeId: string): Promise<FeeBalance & { student: { full_name: string } | null }> {
  const fee = unwrap(await supabase.from('fee_balances').select('*').eq('fee_id', feeId).single()) as unknown as FeeBalance;
  const student = unwrap(await supabase.from('profiles').select('full_name').eq('id', fee.student_id).maybeSingle()) as { full_name: string } | null;
  return { ...fee, student };
}

export interface RecordPaymentResult {
  payment_id: string;
  receipt_id: string;
  receipt_number: string;
  balance_after: number;
}

export async function recordPayment(feeId: string, amount: number, method: PaymentMethod, reference?: string, note?: string): Promise<RecordPaymentResult> {
  return unwrap(
    await supabase.rpc('record_payment', { p_fee_id: feeId, p_amount: amount, p_method: method, p_reference: reference || undefined, p_note: note || undefined }),
  ) as unknown as RecordPaymentResult;
}

export async function generateReceipt(paymentId: string): Promise<{ url: string; number: string }> {
  return callFunction('generate-receipt', { payment_id: paymentId, lang: uiLanguage() });
}

export async function signedUrl(kind: string, id: string, index?: number, download?: boolean): Promise<string> {
  const r = await callFunction<{ url: string }>('signed-url', { kind, id, index, ...(download ? { download: true } : {}) });
  return r.url;
}

/** Validation used by the payment form (also unit tested). */
export function validatePayment(amount: number, balance: number, method: PaymentMethod, reference: string): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return 'payment.errors.amount_positive';
  if (!Number.isInteger(amount)) return 'payment.errors.amount_integer';
  if (amount > balance) return 'payment.errors.amount_exceeds';
  if ((method === 'momo' || method === 'orange') && reference.trim().length < 3) return 'payment.errors.reference_required';
  return null;
}
