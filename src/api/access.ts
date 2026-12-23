import { normalizePhone } from '@/lib/format';
import { callFunction } from '@/lib/functions';

/** Placeholder address of a phone-only login (same rule as the backend `_shared/login.ts`). */
export const PHONE_LOGIN_DOMAIN = 'tel.invalid';

export interface LoginAccess {
  created: boolean;
  /** what the person types on the sign-in screen: e-mail, or phone number (with `-2` on a shared number) */
  login: string;
  kind: 'email' | 'phone';
  password: string;
}

/** Creates or resets the login of a person with a start password (no e-mail is sent). */
export function giveLoginAccess(profileId: string, centreId: string | null, createOnly = false): Promise<LoginAccess> {
  return callFunction('login-access', { profile_id: profileId, centre_id: centreId, create_only: createOnly });
}

/**
 * Turns what was typed in the sign-in field into the address Supabase knows:
 * an e-mail stays as it is; a phone number (`6 57 14 54 91`, `+237657145491`, `+237657145491-2`) becomes the
 * placeholder address of a phone login.
 */
export function loginAddress(input: string): string {
  const s = input.trim();
  if (s.includes('@')) return s.toLowerCase();
  const m = /^(.*?)(?:-(\d))?$/.exec(s)!;
  const digits = normalizePhone(m[1]).slice(1);
  return `${digits}${m[2] && m[2] !== '1' ? `-${m[2]}` : ''}@${PHONE_LOGIN_DOMAIN}`;
}

/** The sign-in name to show for a session user (the phone number for a phone login). */
export function shownLogin(email: string | null | undefined): string {
  if (!email) return '';
  return email.endsWith(`@${PHONE_LOGIN_DOMAIN}`) ? `+${email.slice(0, email.indexOf('@'))}` : email;
}
