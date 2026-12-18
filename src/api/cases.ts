import type { TFunction } from 'i18next';

import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export type CaseKind = 'contract' | 'visa';
export type DocStatus = 'missing' | 'received' | 'checked' | 'rejected';
export interface Instalment {
  label: string;
  amount: number;
  due_days: number;
}
export interface ChecklistItem {
  label: string;
  required: boolean;
}
export interface CaseProduct {
  id: string;
  kind: CaseKind;
  name: string;
  price: number;
  instalments: Instalment[];
  checklist: ChecklistItem[];
  active: boolean;
  open_files: number;
}
export interface Stage {
  id?: string;
  code: string | null;
  name: string | null;
  closes: boolean;
  files?: number;
}
export interface CaseRow {
  id: string;
  kind: CaseKind;
  title: string;
  status: 'open' | 'closed';
  student_id: string;
  student: string;
  stage_id: string;
  stage_code: string | null;
  stage_name: string | null;
  stage_changed_at: string;
  docs_missing: number;
  docs_total: number;
  next_appointment: string | null;
  balance: number;
}
export interface CaseDoc {
  id: string;
  label: string;
  required: boolean;
  status: DocStatus;
  document_id: string | null;
  note: string | null;
}
export interface CaseFile {
  id: string;
  centre_id: string;
  kind: CaseKind;
  title: string;
  status: 'open' | 'closed';
  start_date: string;
  price: number;
  student_id: string;
  student: string;
  stage_id: string;
  stage_changed_at: string;
  closed_at: string | null;
  staff: boolean;
  stages: (Stage & { id: string })[];
  documents: CaseDoc[];
  appointments: { id: string; at: string; title: string; place: string | null; status: 'scheduled' | 'done' | 'cancelled' }[];
  fees: { fee_id: string; label: string; amount: number; paid: number; balance: number; due_date: string; overdue: boolean }[];
  notes: { id: string; kind: 'note' | 'stage'; body: string; at: string; author: string | null }[] | null;
}
export interface MyCase {
  id: string;
  centre_id: string;
  kind: CaseKind;
  title: string;
  status: 'open' | 'closed';
  stage_code: string | null;
  stage_name: string | null;
  docs_missing: number;
  next_appointment: string | null;
}

export const PAGE = 30;

export async function listCaseProducts(centreId: string): Promise<CaseProduct[]> {
  return unwrap(await supabase.rpc('list_case_products', { p_centre: centreId })) as unknown as CaseProduct[];
}
export async function saveCaseProduct(centreId: string, p: Omit<CaseProduct, 'id' | 'open_files'> & { id?: string }): Promise<string> {
  return unwrap(
    await supabase.rpc('save_case_product', {
      p_centre: centreId,
      p_kind: p.kind,
      p_name: p.name.trim(),
      p_price: p.price,
      p_instalments: p.instalments as never,
      p_checklist: p.checklist as never,
      p_active: p.active,
      p_id: p.id,
    }),
  ) as string;
}
export async function listStages(centreId: string, kind: CaseKind): Promise<(Stage & { id: string })[]> {
  return unwrap(await supabase.rpc('case_stages_list', { p_centre: centreId, p_kind: kind })) as unknown as (Stage & { id: string })[];
}
export async function saveStages(centreId: string, kind: CaseKind, stages: Stage[], reason?: string) {
  return unwrap(
    await supabase.rpc('save_case_stages', {
      p_centre: centreId,
      p_kind: kind,
      p_stages: stages.map((s) => ({ id: s.id, name: s.name?.trim() || null, closes: s.closes })) as never,
      p_reason: reason,
    }),
  ) as unknown as (Stage & { id: string })[];
}
export async function openCase(centreId: string, studentId: string, productId: string, start?: string, title?: string): Promise<string> {
  return unwrap(
    await supabase.rpc('open_case', {
      p_centre: centreId,
      p_student: studentId,
      p_product: productId,
      p_start: start || undefined,
      p_title: title?.trim() || undefined,
    }),
  ) as string;
}
export async function listCases(
  centreId: string,
  f: { kind?: CaseKind | null; status?: 'open' | 'closed' | null; search?: string; page?: number } = {},
): Promise<CaseRow[]> {
  return unwrap(
    await supabase.rpc('list_cases', {
      p_centre: centreId,
      p_kind: f.kind ?? undefined,
      p_status: (f.status === null ? null : (f.status ?? 'open')) as string,
      p_search: f.search?.trim() || undefined,
      p_limit: PAGE,
      p_offset: (f.page ?? 0) * PAGE,
    }),
  ) as unknown as CaseRow[];
}
export async function studentCases(studentId: string): Promise<{ id: string; kind: CaseKind; title: string; status: string }[]> {
  return unwrap(
    await supabase
      .from('case_files')
      .select('id, kind, title, status')
      .eq('student_id', studentId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false }),
  ) as never;
}
export async function getCase(id: string): Promise<CaseFile> {
  return unwrap(await supabase.rpc('case_file', { p_case: id })) as unknown as CaseFile;
}
export async function myCases(): Promise<MyCase[]> {
  return unwrap(await supabase.rpc('my_cases')) as unknown as MyCase[];
}
export async function setCaseStage(id: string, stageId: string, note?: string) {
  unwrap(await supabase.rpc('set_case_stage', { p_case: id, p_stage: stageId, p_note: note?.trim() || undefined }));
}
export async function addCaseNote(id: string, body: string) {
  unwrap(await supabase.rpc('add_case_note', { p_case: id, p_body: body.trim() }));
}
export async function addCaseDocument(id: string, label: string, required: boolean) {
  unwrap(await supabase.rpc('add_case_document', { p_case: id, p_label: label.trim(), p_required: required }));
}
export async function setCaseDocument(itemId: string, status: DocStatus, note?: string) {
  unwrap(await supabase.rpc('set_case_document', { p_item: itemId, p_status: status, p_note: note?.trim() || undefined }));
}
export async function submitCaseDocument(itemId: string, documentId: string) {
  unwrap(await supabase.rpc('submit_case_document', { p_item: itemId, p_document: documentId }));
}
export async function saveAppointment(caseId: string, a: { at: string; title: string; place?: string; status?: string; id?: string }) {
  unwrap(
    await supabase.rpc('save_case_appointment', {
      p_case: caseId,
      p_at: a.at,
      p_title: a.title.trim(),
      p_place: a.place?.trim() || undefined,
      p_status: a.status ?? 'scheduled',
      p_id: a.id,
    }),
  );
}

// ---- pure helpers -------------------------------------------------------------------------------

/** Label of a stage: the centre's own name, else the built-in code translated. */
export function stageLabel(t: TFunction, s: { code: string | null; name: string | null } | null | undefined): string {
  if (!s) return '';
  return s.name || (s.code ? t(`cases.stage.${s.code}`) : '');
}

/** "Acompte; 150000; 0" per line → instalments; reports unreadable lines (1-based). */
export function parseInstalments(text: string): { items: Instalment[]; bad: number[] } {
  const items: Instalment[] = [];
  const bad: number[] = [];
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const [label, amount, days] = line.split(/[;|]/).map((x) => x.trim());
    const a = Number((amount ?? '').replace(/[\s.]/g, ''));
    const d = days === undefined || days === '' ? 0 : Number(days);
    if (!label || !Number.isInteger(a) || a < 0 || !Number.isInteger(d) || d < 0) bad.push(i + 1);
    else items.push({ label, amount: a, due_days: d });
  });
  return { items, bad };
}
export function instalmentsText(items: Instalment[]): string {
  return items.map((i) => `${i.label}; ${i.amount}; ${i.due_days}`).join('\n');
}
/** One document per line; a trailing "(optional)" / "(facultatif)" / "(optional)" marks it not required. */
export function parseChecklist(text: string): ChecklistItem[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = l.match(/^(.*?)\s*\((optional|facultatif|optionnel)\)$/i);
      return m ? { label: m[1].trim(), required: false } : { label: l, required: true };
    });
}
export function checklistText(items: ChecklistItem[]): string {
  return items.map((c) => (c.required ? c.label : `${c.label} (optional)`)).join('\n');
}
/** Instalments are fine when empty or when they add up to the price. */
export function planError(price: number, items: Instalment[]): { sum: number } | null {
  if (!items.length) return null;
  const sum = items.reduce((s, i) => s + i.amount, 0);
  return sum === price ? null : { sum };
}
/** Required items done (received or checked) out of required items. */
export function checklistProgress(docs: Pick<CaseDoc, 'required' | 'status'>[]): { done: number; total: number } {
  const req = docs.filter((d) => d.required);
  return { done: req.filter((d) => d.status === 'received' || d.status === 'checked').length, total: req.length };
}
/** Combine a local date and time into an ISO timestamp (device time zone). */
export function localDateTime(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const [h, m] = time.split(':').map(Number);
  if (h > 23 || m > 59) return null;
  const d = new Date(`${date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Known server errors of this module → translated text (else the raw message). */
export function caseError(t: TFunction, msg: string | null | undefined): string {
  if (!msg) return '';
  const sum = msg.match(/instalments_sum: (\d+) <> (\d+)/);
  if (sum) return t('cases.err.sum', { sum: Number(sum[1]), price: Number(sum[2]) });
  if (msg.includes('stage_in_use')) return t('cases.err.stage_in_use');
  if (msg.includes('one stage must close')) return t('cases.err.closing_stage');
  if (msg.includes('reason required')) return t('cases.err.reason');
  if (msg.includes('not a student of this centre')) return t('cases.err.not_student');
  if (msg.includes('module_disabled')) return t('modules.disabled_error.contracts');
  return msg;
}
