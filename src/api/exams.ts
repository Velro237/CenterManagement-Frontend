import { callFunction } from '@/lib/functions';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

export const PROVIDERS = [
  'goethe', 'ecl', 'osd', 'telc', 'testdaf', 'esz',
  'ielts', 'toefl', 'cambridge', 'toeic', 'delf', 'tcf', 'tef', 'hsk', 'dele', 'cils', 'jlpt', 'topik',
] as const;
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export const PROVIDER_LABELS: Record<string, string> = {
  goethe: 'Goethe', ecl: 'ECL', osd: 'ÖSD', telc: 'telc', testdaf: 'TestDaF', esz: 'ESZ',
  ielts: 'IELTS', toefl: 'TOEFL', cambridge: 'Cambridge', toeic: 'TOEIC', delf: 'DELF/DALF', tcf: 'TCF', tef: 'TEF',
  hsk: 'HSK', dele: 'DELE', cils: 'CILS/CELI', jlpt: 'JLPT', topik: 'TOPIK',
};
/** Language of each provider (ECL: several languages → null). Mirrors the backend table exam_providers. */
export const PROVIDER_LANGUAGE: Record<string, string | null> = {
  goethe: 'de', osd: 'de', telc: 'de', testdaf: 'de', esz: 'de', ecl: null,
  ielts: 'en', toefl: 'en', cambridge: 'en', toeic: 'en', delf: 'fr', tcf: 'fr', tef: 'fr', hsk: 'zh', dele: 'es', cils: 'it', jlpt: 'ja', topik: 'ko',
};
/** Level keys offered per provider (CEFR unless the exam has its own scale). */
export function providerLevels(provider: string): string[] {
  if (provider === 'hsk') return ['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6'];
  if (provider === 'jlpt') return ['N5', 'N4', 'N3', 'N2', 'N1'];
  if (provider === 'topik') return ['TOPIK1', 'TOPIK2', 'TOPIK3', 'TOPIK4', 'TOPIK5', 'TOPIK6'];
  return [...LEVELS];
}
export function providersFor(language: string | null | undefined): string[] {
  if (!language) return [...PROVIDERS];
  return PROVIDERS.filter((p) => PROVIDER_LANGUAGE[p] === language || PROVIDER_LANGUAGE[p] === null);
}

export interface OfficialSession {
  id: string;
  provider: string;
  level: string | null;
  level_key: string;
  language: string;
  city: string;
  venue: string | null;
  exam_date: string;
  registration_start: string | null;
  registration_end: string | null;
  fee: number | null;
  currency: string;
  source_url: string | null;
  is_sample: boolean;
  manual: boolean;
}

export interface CalendarFilters {
  language?: string | null;
  provider?: string | null;
  level?: string | null;
  city?: string | null;
}

export async function listOfficialSessions(fromIso: string, f: CalendarFilters = {}): Promise<OfficialSession[]> {
  let q = supabase
    .from('official_exam_sessions')
    .select('id, provider, level, level_key, language, city, venue, exam_date, registration_start, registration_end, fee, currency, source_url, is_sample, manual')
    .eq('status', 'published')
    .gte('exam_date', fromIso)
    .order('exam_date')
    .limit(200);
  if (f.language) q = q.eq('language', f.language);
  if (f.provider) q = q.eq('provider', f.provider);
  if (f.level) q = q.eq('level', f.level as never);
  if (f.city) q = q.eq('city', f.city);
  return unwrap(await q) as OfficialSession[];
}

export type RegistrationStatus = 'not_open' | 'open' | 'closing' | 'closed';

/** Registration window state on a given day; "closing" = 3 days or less left. */
export function registrationStatus(s: Pick<OfficialSession, 'registration_start' | 'registration_end'>, todayIso: string): RegistrationStatus {
  if (s.registration_start && todayIso < s.registration_start) return 'not_open';
  if (s.registration_end) {
    if (todayIso > s.registration_end) return 'closed';
    const days = Math.round((Date.parse(s.registration_end) - Date.parse(todayIso)) / 86400000);
    if (days <= 3) return 'closing';
  }
  return 'open';
}

export interface TargetExam {
  session_id: string | null;
  level: string | null;
  target_date: string | null;
  days_left: number | null;
  provider: string | null;
  city: string | null;
  venue: string | null;
  registration_start: string | null;
  registration_end: string | null;
  fee: number | null;
  registration_status: 'not_open' | 'open' | 'closed' | null;
  session_status: string | null;
}

export async function getMyTarget(): Promise<TargetExam | null> {
  return unwrap(await supabase.rpc('my_target_exam')) as unknown as TargetExam | null;
}

export async function setTargetExam(sessionId: string | null): Promise<TargetExam | null> {
  return unwrap(await supabase.rpc('set_target_exam', { p_session: sessionId ?? undefined })) as unknown as TargetExam | null;
}

// --- super admin -------------------------------------------------------------
export interface ExamSource {
  id: string;
  provider: string;
  name: string;
  url: string | null;
  city: string | null;
  active: boolean;
  last_fetched_at: string | null;
  last_status: 'ok' | 'error' | 'empty' | 'never';
  last_error: string | null;
  last_session_count: number | null;
}

export async function listSources(): Promise<ExamSource[]> {
  return unwrap(
    await supabase
      .from('official_exam_sources')
      .select('id, provider, name, url, city, active, last_fetched_at, last_status, last_error, last_session_count')
      .is('deleted_at', null)
      .order('active', { ascending: false })
      .order('name'),
  ) as ExamSource[];
}

export async function updateSource(id: string, patch: Partial<Pick<ExamSource, 'url' | 'city' | 'active' | 'name'>>): Promise<void> {
  unwrap(await supabase.from('official_exam_sources').update(patch as never).eq('id', id).select('id').single());
}

export interface FetchResult {
  source_id: string;
  name: string;
  status: 'ok' | 'error' | 'empty';
  new: number;
  changed: number;
  removed: number;
  extracted?: number;
  rejected?: number;
  error?: string;
}

export async function runFetch(sourceId?: string): Promise<FetchResult[]> {
  return (await callFunction<{ results: FetchResult[] }>('fetch-official-exams', sourceId ? { source_id: sourceId } : {})).results;
}

export interface ExamPayload {
  provider: string;
  level: string;
  /** non-CEFR scale (HSK, JLPT, TOPIK); the backend then leaves the CEFR level empty */
  level_key?: string | null;
  language?: string | null;
  city: string;
  venue?: string | null;
  exam_date: string;
  registration_start?: string | null;
  registration_end?: string | null;
  fee?: number | null;
  currency?: string;
}

export interface ExamChange {
  id: string;
  source_id: string | null;
  change_type: 'new' | 'changed' | 'removed';
  session_id: string | null;
  payload: ExamPayload;
  previous: ExamPayload | null;
  created_at: string;
  source: { name: string } | null;
}

export async function listPendingChanges(): Promise<ExamChange[]> {
  return unwrap(
    await supabase
      .from('official_exam_changes')
      .select('id, source_id, change_type, session_id, payload, previous, created_at, source:official_exam_sources(name)')
      .eq('status', 'pending')
      .order('created_at'),
  ) as unknown as ExamChange[];
}

export async function reviewChange(id: string, approve: boolean): Promise<void> {
  unwrap(await supabase.rpc('review_exam_change', { p_change: id, p_approve: approve }));
}

export async function reviewAll(approve: boolean): Promise<number> {
  return unwrap(await supabase.rpc('review_all_exam_changes', { p_approve: approve })) as number;
}

export async function upsertExamSession(p: ExamPayload & { id?: string; source_url?: string | null }): Promise<string> {
  return unwrap(await supabase.rpc('upsert_exam_session', { p: p as never })) as string;
}

/** Fields that differ between previous and new payload (for the review diff). */
export function diffFields(prev: ExamPayload | null, next: ExamPayload): (keyof ExamPayload)[] {
  if (!prev) return [];
  const keys: (keyof ExamPayload)[] = ['venue', 'exam_date', 'registration_start', 'registration_end', 'fee', 'currency', 'city', 'level'];
  return keys.filter((k) => (prev[k] ?? null) !== (next[k] ?? null));
}

// --- certificate validity --------------------------------------------------------
export interface CertificateWarning {
  id: string;
  student_id: string;
  full_name: string;
  provider: string;
  level: string;
  certificate_date: string;
  valid_until: string;
  validity: 'warn_10_months' | 'warn_11_months' | 'expired';
  low_modules: string[];
}

export async function certificateWarnings(centreId?: string | null): Promise<CertificateWarning[]> {
  return unwrap(await supabase.rpc('certificate_warnings', { p_centre: centreId ?? undefined })) as unknown as CertificateWarning[];
}

// --- notifications -----------------------------------------------------------------
export interface AppNotification {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
  centre_id?: string | null;
}

export async function listNotifications(profileId: string): Promise<AppNotification[]> {
  return unwrap(
    await supabase.from('notifications').select('id, type, payload, read_at, created_at, centre_id').eq('profile_id', profileId).eq('channel', 'inapp').order('created_at', { ascending: false }).limit(100),
  ) as AppNotification[];
}

export async function markNotificationsRead(ids: string[]): Promise<void> {
  if (!ids.length) return;
  unwrap(await supabase.from('notifications').update({ read_at: new Date().toISOString(), status: 'read' } as never).in('id', ids).select('id'));
}
