import type { TFunction } from 'i18next';

import { PROVIDER_LABELS } from '@/api/exams';
import { formatDate } from '@/lib/format';

/** Human text for an in-app notification (payload values are formatted, unknown types fall back to the type). */
export function notificationText(t: TFunction, type: string, payload: Record<string, unknown>): string {
  const p = payload ?? {};
  const vars: Record<string, unknown> = { ...p };
  for (const k of ['exam_date', 'registration_end', 'expires_at', 'valid_until']) if (typeof p[k] === 'string') vars[k] = formatDate(p[k] as string);
  if (typeof p.role === 'string') vars.role = t(`roles.${p.role}`);
  if (typeof p.provider === 'string') vars.provider = PROVIDER_LABELS[p.provider] ?? p.provider;
  return t(`notif.${type}`, { ...vars, defaultValue: type });
}
