import { supabase } from '@/lib/supabase';
import type { Profile } from '@/auth/types';

export interface ProfilePatch {
  full_name?: string;
  phone?: string;
  email?: string;
  language?: 'fr' | 'en' | 'de';
}

/** Only the fields that differ from the saved profile (unchanged = not sent; an emptied phone / e-mail is sent as ''). */
export function profilePatch(saved: Pick<Profile, 'full_name' | 'phone' | 'email'>, draft: { full_name: string; phone: string; email: string }): ProfilePatch {
  const p: ProfilePatch = {};
  if (draft.full_name.trim() !== saved.full_name) p.full_name = draft.full_name.trim();
  if (draft.phone.trim() !== (saved.phone ?? '')) p.phone = draft.phone.trim();
  if (draft.email.trim().toLowerCase() !== (saved.email ?? '').toLowerCase()) p.email = draft.email.trim();
  return p;
}

/** Saves the signed-in person's own profile (server checks format and that the phone / e-mail is not someone else's). */
export async function updateMyProfile(patch: ProfilePatch): Promise<Profile> {
  const { data, error } = await supabase.rpc('update_my_profile', {
    p_full_name: patch.full_name,
    p_phone: patch.phone,
    p_email: patch.email,
    p_language: patch.language,
  });
  if (error) throw error;
  return data as unknown as Profile;
}

/**
 * Changes the password of the signed-in login. With an e-mail login (also the phone logins created with a start
 * password) the current password is checked first, so an unlocked device left alone cannot be taken over.
 */
export async function changeMyPassword(loginEmail: string | null | undefined, current: string, next: string): Promise<void> {
  if (loginEmail) {
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: current });
    if (error) throw new Error('wrong_password');
  }
  const { error } = await supabase.auth.updateUser({ password: next, data: { must_change_password: false } });
  if (error) throw error;
}
