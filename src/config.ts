/** Single place for the product name so the platform can be renamed. */
export const APP_NAME = 'CenterManagement';

const env = (value: string | undefined, fallback: string) => (value && value.length > 0 ? value : fallback);

// Local defaults point at `supabase start` (public demo anon key, local only).
// EXPO_PUBLIC_* must be referenced statically so Metro can inline them.
export const SUPABASE_URL = env(process.env.EXPO_PUBLIC_SUPABASE_URL, 'http://127.0.0.1:54321');
export const SUPABASE_ANON_KEY = env(
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0',
);
/** Edge Functions base URL. Defaults to Supabase; override for the host-Deno dev server. */
export const FUNCTIONS_URL = env(process.env.EXPO_PUBLIC_FUNCTIONS_URL, `${SUPABASE_URL}/functions/v1`);
/** Public URL of the web app (used for share links). */
export const APP_PUBLIC_URL = env(process.env.EXPO_PUBLIC_APP_URL, 'http://localhost:8081');

export const DEFAULT_LANGUAGE = 'fr' as const;
export const PAGE_SIZE = 25;
/** Demo login hint on the sign-in screen: local stack, or a demo deployment that sets EXPO_PUBLIC_SHOW_DEMO=1. Never on production. */
export const SHOW_DEMO_HINT = process.env.EXPO_PUBLIC_SHOW_DEMO === '1' || /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(SUPABASE_URL);
/**
 * Login e-mails (invitation link, "forgot password" link). Off unless EXPO_PUBLIC_EMAIL_LOGIN=1: without a mail
 * server the owner, manager or front desk gives a start password instead (see LoginAccess).
 */
export const EMAIL_LOGIN = process.env.EXPO_PUBLIC_EMAIL_LOGIN === '1';
/** Sign-in by SMS code. Off unless EXPO_PUBLIC_SMS_LOGIN=1 (needs an SMS provider); phone + password always works. */
export const SMS_LOGIN = process.env.EXPO_PUBLIC_SMS_LOGIN === '1';
