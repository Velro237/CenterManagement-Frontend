import type { TFunction } from 'i18next';

import type { PassRule } from '@/api/grades';

/** "Passed when: average ≥ 60 % and every module ≥ 60 %" (or average only when there is no module minimum). */
export function ruleText(t: TFunction, rule: Pick<PassRule, 'pass_mark' | 'module_min'>): string {
  return rule.module_min != null ? t('grades.rule_modules', { mark: rule.pass_mark, min: rule.module_min }) : t('grades.rule_total', { mark: rule.pass_mark });
}
