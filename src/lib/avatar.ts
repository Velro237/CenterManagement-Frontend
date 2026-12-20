import { SUPABASE_URL } from '@/config';

/** Public URL of a profile picture (bucket "avatars", random file names). */
export function avatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/avatars/${path.split('/').map(encodeURIComponent).join('/')}`;
}
