import { FUNCTIONS_URL, SUPABASE_ANON_KEY } from '@/config';
import { supabase } from '@/lib/supabase';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

/** Call an Edge Function (contract in backend docs/API.md). */
export async function callFunction<T>(
  name: string,
  body?: unknown,
  init?: { method?: 'GET' | 'POST'; query?: Record<string, string> },
): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token ?? SUPABASE_ANON_KEY;
  const qs = init?.query ? `?${new URLSearchParams(init.query).toString()}` : '';
  const res = await fetch(`${FUNCTIONS_URL}/${name}${qs}`, {
    method: init?.method ?? 'POST',
    headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, json?.error?.code ?? 'internal', json?.error?.message ?? res.statusText, json?.error?.details);
  }
  return json as T;
}
