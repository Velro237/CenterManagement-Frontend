import type { TFunction } from 'i18next';

/** "feature not in plan: payroll" → translated hint; null for other messages. */
export function planErrorText(t: TFunction, message: string): string | null {
  const m = /feature not in plan: (\w+)/.exec(message) ?? /feature_not_in_plan/.exec(message);
  if (!m) return null;
  const feature = m[1] ? t(`plan.feature.${m[1]}`, { defaultValue: m[1] }) : '';
  return t('plan.locked', { feature });
}
