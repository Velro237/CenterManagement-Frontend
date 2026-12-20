import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

/** Learning without a centre: self-registration and the learner profile (language, level, goal, certificates). */

export const GOALS = ['studies', 'work', 'training', 'family', 'exam', 'travel', 'personal', 'other'] as const;
export type Goal = (typeof GOALS)[number];

export interface SignupLevel {
  key: string;
  label: string;
  cefr: string | null;
  has_content: boolean;
}
export interface SignupLanguage {
  code: string;
  names: Record<string, string>;
  native_name: string;
  scheme: string;
  levels: SignupLevel[];
  providers: { code: string; name: string }[];
}
export interface SignupOptions {
  languages: SignupLanguage[];
  goals: Goal[];
}

export interface LearnerCertificate {
  language: string;
  provider?: string | null;
  provider_name?: string | null;
  level_key: string;
  year?: number | null;
}

/** What the person types (account data apart). */
export interface LearnerInput {
  full_name: string;
  phone?: string | null;
  email?: string | null;
  language: string;
  level_key: string;
  goal: Goal;
  goal_note?: string | null;
  certificates: LearnerCertificate[];
  ui_language?: string | null;
}

export interface LearnerProfile {
  language: string;
  scheme: string;
  level_key: string;
  label: string;
  goal: Goal;
  goal_note: string | null;
  has_certificates: boolean;
  certificates: LearnerCertificate[];
  source: 'self' | 'centre';
  platform_centre_id: string | null;
  level_id: string | null;
  online_member: boolean;
  price_app_pass: number | null;
  has_app_content: boolean;
  pass: { id: string; status: string; expires_at: string | null } | null;
}

export interface RegisterResult {
  centre_id: string;
  membership_id: string;
  level_id: string;
  language: string;
  level_key: string;
  has_app_content: boolean;
  price_app_pass: number;
}

/** Metadata key on the login: a sign-up that waits for the e-mail confirmation finishes on the first sign-in. */
export const PENDING_SIGNUP_KEY = 'learner_signup';

export async function signupOptions(): Promise<SignupOptions> {
  return unwrap(await supabase.rpc('learner_signup_options')) as unknown as SignupOptions;
}

export function registerArgs(i: LearnerInput) {
  return {
    p_full_name: i.full_name.trim(),
    p_language: i.language,
    p_level_key: i.level_key,
    p_goal: i.goal,
    p_phone: i.phone?.trim() ? i.phone.trim() : undefined,
    p_email: i.email?.trim() ? i.email.trim() : undefined,
    p_goal_note: i.goal_note?.trim() ? i.goal_note.trim() : undefined,
    p_certificates: i.certificates.map((c) => ({ language: c.language, provider: c.provider ?? null, level_key: c.level_key, year: c.year ?? null })),
    p_ui_language: i.ui_language ?? undefined,
  };
}

export async function registerLearner(i: LearnerInput): Promise<RegisterResult> {
  return unwrap(await supabase.rpc('register_learner', registerArgs(i) as never)) as unknown as RegisterResult;
}

export async function myLearnerProfile(): Promise<LearnerProfile | null> {
  return (unwrap(await supabase.rpc('my_learner_profile')) as unknown as LearnerProfile | null) ?? null;
}

/** A pending sign-up stored on the login (e-mail confirmation on), or null. */
export function pendingSignup(meta: Record<string, unknown> | null | undefined): LearnerInput | null {
  const v = meta?.[PENDING_SIGNUP_KEY] as Partial<LearnerInput> | undefined;
  if (!v || typeof v !== 'object' || !v.full_name || !v.language || !v.level_key || !v.goal) return null;
  return { certificates: [], ...v } as LearnerInput;
}

/** Finishes a pending sign-up once; returns true when a registration was made. Errors keep the pending data for the form. */
export async function finishPendingSignup(): Promise<boolean> {
  const { data } = await supabase.auth.getUser();
  const pending = pendingSignup(data.user?.user_metadata);
  if (!pending) return false;
  await registerLearner(pending);
  await supabase.auth.updateUser({ data: { [PENDING_SIGNUP_KEY]: null } });
  return true;
}
