import type { TFunction } from 'i18next';

import { adminErrorKey } from '@/api/admin';
import { isNetworkError } from '@/lib/offlineQueue';
import { planErrorText } from '@/lib/planError';

/**
 * Generic server messages (RPC `raise exception`, PostgREST, auth) → i18n keys.
 * Specific screens keep their own mappings; this is the fallback so nobody sees raw English
 * database messages such as "not allowed" in a French or German UI.
 */
const GENERIC: [RegExp, string][] = [
  [/^student contact conflict$/i, 'sdetails.registration_contact_conflict'],
  [/^document download failed$/i, 'students.doc_download_failed'],
  [/^invalid session date or time|^session time is already booked/i, 'sched.session_date_or_conflict'],
  [/^class has teaching history/i, 'staff.teaching_history'],
  [/^class teacher changed/i, 'staff.teacher_changed'],
  [/^staff contact matches different people/i, 'staff.contacts_mismatch'],
  [/^staff contact already in use/i, 'errors.contact_in_use'],
  [/^staff contact confirmation required/i, 'staff.contact_confirmation_required'],
  [/^platform_right_missing/i, 'errors.platform_right'],
  [/^right_missing/i, 'errors.right_missing'],
  [/user already registered|email.*already.*registered/i, 'errors.account_exists'],
  [/password should be at least|weak.?password/i, 'errors.weak_password'],
  [/^reference_used/i, 'errors.reference_used'],
  [/^online payment cannot be cancelled$/i, 'errors.online_payment_void'],
  [/^fee already paid$/i, 'errors.fee_already_paid'],
  [/^session cancelled$/i, 'errors.session_cancelled'],
  [/^session in the future$/i, 'errors.session_future'],
  [/^session already marked$/i, 'errors.session_marked'],
  [/^payroll_missing_rate/i, 'errors.payroll_missing_rate'],
  [/^enrolment is not active$/i, 'errors.enrolment_inactive'],
  [/^payroll_outdated$/i, 'errors.payroll_outdated'],
  [/^payroll (period overlaps|for this period is already)/i, 'errors.payroll_overlap'],
  [/^payroll entry is (already paid|final)$/i, 'errors.payroll_paid'],
  [/^batch is full$/i, 'errors.intake_full'],
  [/^registration closed$/i, 'errors.intake_closed'],
  [/^already enrolled$/i, 'errors.intake_enrolled'],
  [/^capacity below enrolled students/i, 'errors.intake_capacity'],
  [/^start date in the past$/i, 'errors.intake_past'],
  [/^register the person as a student first$/i, 'errors.intake_student_first'],
  [/^request already closed$/i, 'errors.intake_done'],
  [/^course has ended$/i, 'errors.intake_ended'],
  [/^owner only: (classes|teachers)$/i, 'errors.owner_classes'],
  [/^owner only: prices$/i, 'errors.forbidden'],
  [/^exam not held yet$/i, 'errors.exam_not_held'],
  [/^exam_room_busy/i, 'errors.exam_room_busy'],
  [/^exam before course start$/i, 'errors.exam_before_start'],
  [/^exam has results$/i, 'errors.exam_has_results'],
  [/^end must be after start$/i, 'errors.end_after_start'],
  [/^retake before the exam$/i, 'errors.retake_before'],
  [/^retake already planned/i, 'errors.retake_planned'],
  [/^no retake left/i, 'errors.retake_none_left'],
  [/^already passed/i, 'errors.already_passed'],
  [/^no student for this retake$/i, 'errors.retake_no_student'],
  [/^student not in this (retake|course)$/i, 'errors.exam_not_candidate'],
  [/^later attempt planned/i, 'errors.exam_later_attempt'],
  [/^certificate_not_eligible/i, 'errors.certificate_not_eligible'],
  [/^pass_rule/i, 'errors.pass_rule'],
  [/^language \S+ still has levels$/i, 'errors.language_in_use'],
  [/^language \S+ is not taught by this centre$/i, 'errors.language_not_offered'],
  [/^at least one language required$/i, 'errors.language_required'],
  [/^scores_incomplete/i, 'errors.scores_incomplete'],
  [/^score out of range/i, 'errors.score_range'],
  [/^absence in the past$/i, 'errors.absence_past'],
  [/^schedule slots overlap$/i, 'errors.schedule_overlap'],
  [/^substitute (must be|is the class teacher)/i, 'errors.substitute_teacher'],
  [/^network: the network head/i, 'errors.network_owner'],
  [/^(not yourself|you cannot change your own membership)$/i, 'errors.not_yourself'],
  [/^(not allowed|owner only|super admin only|organisation head only|staff only|teacher only)$/i, 'errors.forbidden'],
  [/^branch creation not enabled/i, 'errors.forbidden'],
  [/permission denied|row-level security|violates row-level/i, 'errors.forbidden'],
  [/not authenticated|jwt expired|invalid jwt|session.*(missing|expired)|refresh token/i, 'errors.session'],
  [/^staff name differs/i, 'staff.name_differs_error'],
  [/^staff identity locked$/i, 'personal.locked.elsewhere'],
  [/^contract end required$/i, 'employment.invalid.end_date_required'],
  [/^invalid window$/i, 'employment.invalid.work_hours'],
  [/^tutor is the class teacher$/i, 'teachers.tutor_is_teacher'],
  [/^tutor not available$/i, 'teachers.tutor_busy'],
  [/^invalid color$/i, 'certs.tpl.bad_color'],
  [/^text too long$/i, 'errors.too_long'],
  [/^owner only/i, 'errors.forbidden'],
  [/^contact in use$/i, 'errors.contact_in_use'],
  [/duplicate key|already exists|already used/i, 'errors.duplicate'],
  [/^[a-z _]+ not found$|the result contains 0 rows|PGRST116/i, 'errors.not_found'],
  [/^reason required$/i, 'errors.reason'],
  [/limit reached/i, 'errors.limit'],
  [/level pass required/i, 'errors.pass_required'],
  [/module_disabled/i, 'errors.module_disabled'],
  [/^payment_blocked$/i, 'errors.payment_blocked'],
  [/^level_fees_open$/i, 'errors.level_fees_open'],
  [/^previous_level_unpaid$/i, 'errors.previous_level_unpaid'],
  [/^due_after_level_deadline$/i, 'errors.due_after_level_deadline'],
  [/^target date in the past$/i, 'errors.target_past'],
  [/rate limit|too many requests|over_request_rate_limit|for security purposes/i, 'errors.rate_limit'],
  [/sending (confirmation )?otp|sms provider|twilio|error sending/i, 'errors.sms'],
  [/date\/time field value out of range|invalid input syntax for type (date|timestamp)/i, 'errors.date'],
  [/invalid input syntax for type (integer|numeric|bigint)/i, 'errors.number'],
  [/^invalid phone$/i, 'errors.phone'],
  [/^invalid email$/i, 'errors.email'],
  [/^invalid date of birth$/i, 'errors.date'],
  [/^[a-z _]+ required$/i, 'errors.required'],
  [/^invalid [a-z _]+$/i, 'errors.invalid'],
];

export function errorKey(message: string): string | null {
  return GENERIC.find(([re]) => re.test(message.trim()))?.[1] ?? null;
}

/** User-facing text for any thrown error (network, plan gate, known server messages, else the raw message). */
export function errorText(t: TFunction, e: unknown): string {
  const msg = String((e as { message?: string })?.message ?? e ?? '').trim();
  if (!msg) return t('common.error');
  if (isNetworkError(e)) return t('errors.network');
  const plan = planErrorText(t, msg);
  if (plan) return plan;
  const admin = adminErrorKey(msg);
  if (admin) return t(admin);
  const key = errorKey(msg);
  // messages such as "exam_room_busy: Final" name what is concerned after the colon
  return key ? t(key, { detail: msg.split(': ').slice(1).join(': ') }) : msg;
}
