import type { CentreDetails } from '@/api/admin';
import { signedUrl } from '@/api/finance';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';

/** How the centre presents itself on receipts, payslips, contracts and reports. */
export interface Branding {
  primary_color?: string;
  slogan?: string;
  footer?: string;
}
export interface CentreProfile {
  id: string;
  name: string;
  city: string;
  contact: { phone?: string; email?: string; address?: string };
  details: CentreDetails;
  branding: Branding;
  logo_path: string | null;
  updated_at: string;
  can_edit: boolean;
  network: string | null;
}
export async function getCentreProfile(centreId: string): Promise<CentreProfile> {
  return unwrap(await supabase.rpc('centre_profile', { p_centre: centreId })) as unknown as CentreProfile;
}
/** Only the given blocks and keys change; '' clears a key. */
export async function saveCentreProfile(
  centreId: string,
  p: { name?: string; city?: string; contact?: CentreProfile['contact']; details?: Record<string, string>; branding?: Branding },
): Promise<CentreProfile> {
  return unwrap(await supabase.rpc('update_centre_profile', { p_centre: centreId, p: p as never })) as unknown as CentreProfile;
}
export function centreLogoUrl(centreId: string): Promise<string> {
  return signedUrl('centre_logo', centreId);
}
