import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export type CertStatus = 'draft' | 'issued' | 'replaced' | 'revoked';

export interface CertificateRow {
  id: string;
  centre_id: string;
  student_id: string;
  student_name: string;
  class_id: string | null;
  class_name: string | null;
  level: string;
  number: string;
  status: CertStatus;
  issued_at: string | null;
  pdf_path: string | null;
  verification_token: string;
  replaced_by: string | null;
  revoked_reason: string | null;
  created_at: string;
  data: { student_name?: string; final_grade_pct?: number | null; modules?: Partial<Record<'lesen' | 'horen' | 'schreiben' | 'sprechen', number>> | null; hours?: number | null; start_date?: string; end_date?: string; date_of_birth?: string | null };
}

export async function listCertificates(filter: { centreId?: string | null; classId?: string | null; studentId?: string | null; status?: CertStatus | null }): Promise<CertificateRow[]> {
  let q = supabase.from('certificate_list').select('*').order('created_at', { ascending: false }).limit(200);
  if (filter.centreId) q = q.eq('centre_id', filter.centreId);
  if (filter.classId) q = q.eq('class_id', filter.classId);
  if (filter.studentId) q = q.eq('student_id', filter.studentId);
  if (filter.status) q = q.eq('status', filter.status);
  return unwrap(await q) as unknown as CertificateRow[];
}

export async function setEnrolmentResult(enrolmentId: string, status: 'active' | 'completed' | 'passed' | 'failed') {
  return unwrap(await supabase.rpc('set_enrolment_result', { p_enrolment: enrolmentId, p_status: status })) as unknown as { certificate_id: string | null };
}
export async function approveCertificate(id: string) {
  return unwrap(await supabase.rpc('approve_certificate', { p_id: id })) as unknown as { id: string; number: string };
}
export async function prepareClass(classId: string) {
  return unwrap(await supabase.rpc('prepare_class_certificates', { p_class: classId })) as unknown as { drafts: number; passed_students: number };
}
export async function issueClass(classId: string) {
  return unwrap(await supabase.rpc('issue_class_certificates', { p_class: classId })) as unknown as { id: string; number: string }[];
}
export async function reissueCertificate(id: string, changes: Record<string, unknown>, reason: string) {
  return unwrap(await supabase.rpc('reissue_certificate', { p_id: id, p_changes: changes as never, p_reason: reason })) as unknown as { id: string; number: string };
}
export async function revokeCertificate(id: string, reason: string) {
  return unwrap(await supabase.rpc('revoke_certificate', { p_id: id, p_reason: reason }));
}
export function generateCertificatePdf(id: string) {
  return callFunction<{ url: string; verify_url: string; number: string; status: CertStatus }>('generate-certificate', { certificate_id: id });
}

export interface Verification {
  status: 'valid' | 'revoked' | 'replaced' | 'not_found';
  number?: string;
  type?: 'course_certificate' | 'attestation_de_niveau';
  student_name?: string;
  level?: string;
  centre_name?: string;
  centre_city?: string;
  issued_at?: string;
  course_start?: string | null;
  course_end?: string | null;
  replaced_by_number?: string | null;
  revoked_reason?: string | null;
}
export async function verifyCertificate(token: string): Promise<Verification> {
  return unwrap(await supabase.rpc('verify_certificate', { p_token: token })) as unknown as Verification;
}

export interface ReceiptVerification {
  status: 'valid' | 'voided' | 'not_found';
  number?: string;
  amount?: number;
  paid_at?: string;
  method?: string;
  student_name?: string;
  centre_name?: string;
  centre_city?: string;
  voided_at?: string | null;
}
/** Receipt tokens start with "r"; certificate tokens are plain hex. Both QR codes open /verify/<token>. */
export const isReceiptToken = (token: string) => /^r[0-9a-f]{32}$/.test(token);
export async function verifyReceipt(token: string): Promise<ReceiptVerification> {
  return unwrap(await supabase.rpc('verify_receipt', { p_token: token })) as unknown as ReceiptVerification;
}

export interface Template {
  id: string;
  centre_id: string;
  name: string;
  type: 'course_certificate' | 'attestation_de_niveau';
  language: 'fr' | 'en' | 'de';
  layout: { primary_color?: string; title_fr?: string; title_en?: string; title_de?: string; note_fr?: string; note_en?: string; note_de?: string };
  signature_image_path: string | null;
  stamp_image_path: string | null;
  is_default: boolean;
}
export async function getDefaultTemplate(centreId: string): Promise<Template | null> {
  return unwrap(
    await supabase.from('certificate_templates').select('*').eq('centre_id', centreId).is('deleted_at', null).order('is_default', { ascending: false }).limit(1).maybeSingle(),
  ) as unknown as Template | null;
}
export async function saveTemplate(t: Template): Promise<void> {
  const { id, centre_id, name, type, language, layout, signature_image_path, stamp_image_path } = t;
  if (id) {
    unwrap(await supabase.from('certificate_templates').update({ name, type, language, layout, signature_image_path, stamp_image_path }).eq('id', id).select('id'));
  } else {
    unwrap(await supabase.from('certificate_templates').insert({ centre_id, name, type, language, layout, signature_image_path, stamp_image_path, is_default: true }).select('id'));
  }
}

/** Centre logo (printed on certificates). Stored in the private `branding` bucket; only the owner may set it. */
export async function getCentreLogo(centreId: string): Promise<string | null> {
  const row = unwrap(await supabase.from('centres').select('logo_path').eq('id', centreId).maybeSingle()) as { logo_path: string | null } | null;
  return row?.logo_path ?? null;
}
export async function setCentreLogo(centreId: string, path: string): Promise<void> {
  unwrap(await supabase.from('centres').update({ logo_path: path }).eq('id', centreId).select('id'));
}
