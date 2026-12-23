import type { TFunction } from 'i18next';

import { PROVIDER_LABELS } from '@/api/exams';
import { formatDate, formatDateTime, formatXAF } from '@/lib/format';

/** Human text for an in-app notification (payload values are formatted, unknown types fall back to the type). */
export function notificationText(t: TFunction, type: string, payload: Record<string, unknown>): string {
  const p = payload ?? {};
  const vars: Record<string, unknown> = { ...p };
  for (const k of ['exam_date', 'registration_end', 'expires_at', 'valid_until', 'until', 'date', 'start_date'])
    if (typeof p[k] === 'string') vars[k] = formatDate(p[k] as string);
  if (typeof p.due_date === 'string') vars.due_date = formatDate(p.due_date);
  if (typeof p.amount === 'number') vars.amount = formatXAF(p.amount);
  if (typeof p.due_at === 'string') vars.due_at = formatDateTime(p.due_at);
  if (typeof p.role === 'string') vars.role = t(`roles.${p.role}`);
  if (typeof p.provider === 'string') vars.provider = PROVIDER_LABELS[p.provider] ?? p.provider;
  if (type === 'assignment_due_soon' && typeof p.stage === 'string') vars.context = p.stage;
  if (type === 'case_stage') vars.stage = p.stage_name || (p.stage_code ? t(`cases.stage.${p.stage_code}`) : '');
  if (type === 'case_appointment' && typeof p.at === 'string') vars.at = formatDateTime(p.at);
  if (type === 'teacher_absent' || type === 'substitute_assigned') for (const k of ['from', 'to']) if (typeof p[k] === 'string') vars[k] = formatDate(p[k] as string);
  if (type === 'assessment_result') vars.outcome = t(p.passed ? 'assess.result_passed' : 'assess.result_failed');
  const text = t(`notif.${type}`, { ...vars, defaultValue: type });
  // copy for a parent: name the child first (the own-type texts stay unchanged)
  if (typeof p.child_id === 'string' && typeof p.student === 'string' && !CHILD_TYPES.has(type)) return `${p.student} · ${text}`;
  return text;
}
const CHILD_TYPES = new Set(['absence_alert', 'meeting_answered']);

/** Screen a notification opens (null = none). */
export function notificationTarget(type: string, centreId: string | null, payload: Record<string, unknown>): string | null {
  const p = payload ?? {};
  if (typeof p.assignment_id === 'string') return `/assignment/${p.assignment_id}`;
  if (type === 'guardian_consent_request') return '/my-guardians';
  if (type === 'absence_alert_staff' || type === 'meeting_requested') return '/desk-tasks';
  if (typeof p.child_id === 'string' && centreId) return `/child/${centreId}/${p.child_id}`;
  if (type === 'attendance_draft' && typeof p.session_id === 'string') return `/attendance/${p.session_id}`;
  if ((type === 'assessment_at_risk_staff' || type === 'promotion_pending') && typeof p.class_id === 'string') return `/class-results/${p.class_id}`;
  if (type === 'reports_to_sign' && typeof p.class_id === 'string') return `/reports/${p.class_id}`;
  if (type === 'parent_invited' || type === 'report_available') return '/home';
  if (type === 'intake_request' || type === 'intake_seat_free' || type === 'promotion_due') return '/intakes';
  if (type === 'intake_seat') return '/home';
  if (type === 'daily_summary') return '/director';
  if (type === 'teacher_absent') return '/availability';
  if (type === 'substitute_assigned') return '/my-schedule';
  if (type === 'reports_to_comment' && typeof p.class_id === 'string') return `/reports/${p.class_id}`;
  if ((type === 'support_new' || type === 'support_reply') && typeof p.ticket_id === 'string') return `/support/${p.ticket_id}`;
  if (type.startsWith('case_') && typeof p.case_id === 'string') return `/case/${p.case_id}`;
  return null;
}
