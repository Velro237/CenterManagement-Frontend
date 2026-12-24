import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { TFunction } from 'i18next';
import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button, IconButton, ProgressBar, Text } from 'react-native-paper';

import {
  averagePct,
  deadlineState,
  type FileCourse,
  type FileHistoryEntry,
  type FilePayment,
  paymentsByDay,
  type Person,
  type StudentFile,
} from '@/api/studentFile';
import { Panel, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { formatDate, formatDateTime, formatTime, formatXAF, isoDate } from '@/lib/format';
import { enrolmentPhase } from '@/lib/filters';
import { levelLabel } from '@/lib/levels';
import { ReceiptDownloadButton } from '@/features/finance/ReceiptDownloadButton';
import { VoidPaymentButton } from '@/features/finance/VoidPaymentButton';
import { palette, radius, spacing } from '@/theme';

export type FileTab = 'overview' | 'school' | 'attendance' | 'exams' | 'payments' | 'family' | 'history' | 'documents';

const TAB_ICONS: Record<FileTab, string> = {
  overview: 'view-dashboard-outline',
  school: 'school-outline',
  attendance: 'calendar-check-outline',
  exams: 'certificate-outline',
  payments: 'cash-multiple',
  family: 'account-group-outline',
  history: 'history',
  documents: 'folder-outline',
};

/** Scrollable tab strip of the student file (works on phones and wide screens). */
export function FileTabs({ tabs, value, onChange, badges }: { tabs: FileTab[]; value: FileTab; onChange: (t: FileTab) => void; badges?: Partial<Record<FileTab, string | number>> }) {
  const { t } = useTranslation();
  // wide screens: all tabs visible in rows; phones: one swipeable row
  const wide = useWindowDimensions().width >= 900;
  const items = tabs.map((k) => {
        const on = k === value;
        const badge = badges?.[k];
        return (
          <Pressable
            key={k}
            testID={`student-tab-${k}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(k)}
            style={[styles.tab, on && styles.tabOn]}
          >
            <MaterialCommunityIcons name={TAB_ICONS[k] as never} size={18} color={on ? '#FFFFFF' : palette.brand} />
            <Text style={[styles.tabText, on && styles.tabTextOn]}>{t(`sfile.tab.${k}`)}</Text>
            {badge !== undefined && badge !== 0 && badge !== '' ? (
              <View style={[styles.badge, on && styles.badgeOn]}>
                <Text style={[styles.badgeText, on && styles.badgeTextOn]}>{badge}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      });
  if (wide)
    return (
      <View style={[styles.tabs, styles.tabsWrap]} testID="student-tabs">
        {items}
      </View>
    );
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} testID="student-tabs">
      {items}
    </ScrollView>
  );
}

const digits = (p: string) => p.replace(/[^0-9]/g, '');

/** Call and WhatsApp buttons next to a phone number. */
export function ContactButtons({ phone, testID }: { phone: string | null | undefined; testID?: string }) {
  const { t } = useTranslation();
  if (!phone) return null;
  return (
    <View style={styles.row}>
      <IconButton icon="phone" size={18} mode="contained-tonal" accessibilityLabel={t('sfile.call')} testID={testID ? `${testID}-call` : undefined} onPress={() => void Linking.openURL(`tel:${phone}`)} />
      <IconButton
        icon="whatsapp"
        size={18}
        mode="contained-tonal"
        iconColor="#128C7E"
        accessibilityLabel="WhatsApp"
        testID={testID ? `${testID}-wa` : undefined}
        onPress={() => void Linking.openURL(`https://wa.me/${digits(phone)}`)}
      />
    </View>
  );
}

function PersonRow({ label, person, testID }: { label: string; person: Person | null; testID?: string }) {
  if (!person) return null;
  return (
    <View style={styles.personRow} testID={testID}>
      <View style={{ flex: 1 }}>
        <Text variant="labelSmall" style={styles.muted}>
          {label}
        </Text>
        <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
          {person.name}
        </Text>
        {person.phone ? (
          <Text variant="bodySmall" style={styles.muted}>
            {person.phone}
          </Text>
        ) : null}
      </View>
      <ContactButtons phone={person.phone} />
    </View>
  );
}

function KeyValue({ label, value, testID }: { label: string; value: React.ReactNode; testID?: string }) {
  return (
    <View style={styles.kv} testID={testID}>
      <Text variant="bodySmall" style={styles.muted}>
        {label}
      </Text>
      <Text variant="bodyMedium" style={styles.kvValue}>
        {value}
      </Text>
    </View>
  );
}

const pct = (n: number | null | undefined) => (n == null ? '–' : `${Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`);

const attendanceColor: Record<string, string> = { present: palette.success, late: palette.warning, absent: palette.danger, excused: palette.info };
const enrolmentColor: Record<string, string> = { active: palette.brand, upcoming: palette.info, ended: palette.warning, passed: palette.success, completed: palette.muted, failed: palette.danger, dropped: palette.muted };

export function courseTitle(t: TFunction, c: Pick<FileCourse, 'level_key' | 'language' | 'class'>) {
  return `${levelLabel(t, c)} · ${c.class}`;
}

// ---------------------------------------------------------------------------------------------
// Course card (overview + school)
// ---------------------------------------------------------------------------------------------
export function CourseCard({ c, showFees, action }: { c: FileCourse; showFees: boolean; action?: React.ReactNode }) {
  const { t } = useTranslation();
  const progress = c.sessions_total > 0 ? Math.min(1, c.sessions_held / c.sessions_total) : 0;
  const state = deadlineState(c.fees, isoDate());
  const phase = enrolmentPhase(c.status, c.start_date, c.end_date);
  return (
    <Panel testID={`course-${c.enrolment_id}`}>
      <Pressable onPress={() => router.push(`/class/${c.class_id}`)} style={styles.courseHead} accessibilityRole="link">
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="titleMedium" style={{ fontWeight: '700' }}>
            {courseTitle(t, c)}
          </Text>
          <Text variant="bodySmall" style={styles.muted}>
            {t('sfile.course_dates', { start: formatDate(c.start_date), end: formatDate(c.end_date) })}
            {c.room ? ` · ${c.room}` : ''} · {t('sfile.enrolled_on', { date: formatDate(c.enrolled_at) })}
          </Text>
        </View>
        <StatusChip label={t(`students.enrolment_status.${phase}`, { defaultValue: c.status })} color={enrolmentColor[phase] ?? palette.muted} />
      </Pressable>
      <View style={{ gap: 4 }}>
        <Text variant="bodySmall" style={styles.muted}>
          {t('sfile.progress', { held: c.sessions_held, total: c.sessions_total })}
        </Text>
        <ProgressBar progress={progress} color={palette.brand} style={styles.progress} />
      </View>
      <View style={styles.kvGrid}>
        <KeyValue label={t('sfile.attendance_rate')} value={pct(c.attendance.rate)} />
        <KeyValue label={t('sfile.absences')} value={`${c.attendance.absent} (+${c.attendance.excused} ${t('attendance.excused').toLowerCase()})`} />
        {c.result ? <KeyValue label={c.result.final_done ? t('sfile.final_result') : t('sfile.running_result')} value={pct(c.result.total_pct ?? c.result.running_pct)} /> : null}
        {showFees && c.fees && c.fees.total > 0 ? (
          <KeyValue
            label={t('sfile.paid_of', { total: formatXAF(c.fees.total) })}
            value={<Text style={{ color: state === 'late' ? palette.danger : state === 'paid' ? palette.success : palette.ink, fontWeight: '700' }}>{formatXAF(c.fees.paid)}</Text>}
          />
        ) : null}
      </View>
      {c.teacher || c.tutors.length ? (
        <View style={styles.people}>
          <PersonRow label={t('sfile.teacher')} person={c.teacher} />
          {c.tutors.map((p) => (
            <PersonRow key={p.id} label={t('roles.tutor')} person={p} />
          ))}
        </View>
      ) : null}
      {action}
    </Panel>
  );
}

// ---------------------------------------------------------------------------------------------
// Payment deadlines per course
// ---------------------------------------------------------------------------------------------
const deadlineColor = { paid: palette.success, ok: palette.info, soon: palette.warning, late: palette.danger, none: palette.muted };

export function CourseDeadlines({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  const rows = f.courses.filter((c) => c.fees && c.fees.total > 0 && c.status !== 'dropped');
  const days = f.policy.level_deadline_days;
  return (
    <Panel title={t('sfile.deadlines_title')} icon="calendar-clock" testID="course-deadlines">
      <Text variant="bodySmall" style={styles.muted} testID="deadline-rule">
        {days != null ? t('sfile.deadline_rule', { days }) : t('sfile.deadline_rule_off')}{' '}
        {f.policy.level_paid_required ? t('sfile.paid_rule') : ''}
      </Text>
      {rows.length === 0 ? <Text variant="bodySmall">{t('students.no_fees')}</Text> : null}
      {rows.map((c) => {
        const s = deadlineState(c.fees, isoDate());
        const fees = c.fees!;
        return (
          <View key={c.enrolment_id} style={styles.deadlineRow} testID={`course-deadline-${c.enrolment_id}`}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                {courseTitle(t, c)}
              </Text>
              <ProgressBar progress={fees.total ? fees.paid / fees.total : 0} color={deadlineColor[s]} style={styles.progress} />
              <Text variant="bodySmall" style={styles.muted}>
                {t('sfile.paid_of_amount', { paid: formatXAF(fees.paid), total: formatXAF(fees.total) })}
                {fees.open > 0 ? ` · ${t('sfile.open_amount', { amount: formatXAF(fees.open) })}` : ''}
                {fees.deadline && fees.open > 0 ? ` · ${t('sfile.pay_before', { date: formatDate(fees.deadline) })}` : ''}
              </Text>
            </View>
            <StatusChip label={t(`sfile.deadline_state.${s}`)} color={deadlineColor[s]} />
          </View>
        );
      })}
    </Panel>
  );
}

// ---------------------------------------------------------------------------------------------
// Payment history: who collected, when, how
// ---------------------------------------------------------------------------------------------
function methodLabel(t: TFunction, p: FilePayment) {
  return t(`payment.method_${p.method}`, { defaultValue: p.method });
}

function collectedText(t: TFunction, p: FilePayment) {
  if (p.online || !p.collected_by) return t('sfile.paid_online', { provider: p.provider === 'manual' ? '' : p.provider });
  const role = p.collected_by.role ? t(`roles.${p.collected_by.role}`) : '';
  return t('sfile.collected_by', { name: p.collected_by.name, role: role ? ` (${role})` : '' });
}

const statusColor = { paid: palette.success, pending: palette.warning, failed: palette.danger, cancelled: palette.muted };

export function PaymentHistory({ payments, onVoided }: { payments: FilePayment[]; onVoided?: () => void }) {
  const { t } = useTranslation();
  const groups = paymentsByDay(payments);
  const total = payments.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
  return (
    <Panel title={t('sfile.payment_history')} icon="cash-check" testID="payment-history" right={<Text style={{ fontWeight: '700' }}>{formatXAF(total)}</Text>}>
      {payments.length === 0 ? <Text testID="payment-history-empty">{t('students.no_payments')}</Text> : null}
      {groups.map((g) => (
        <View key={g.day} style={{ gap: spacing.sm }}>
          <Text variant="labelMedium" style={styles.dayHead}>
            {formatDate(g.day)} · {formatXAF(g.total)}
          </Text>
          {g.items.map((p) => (
            <View key={p.id} style={styles.payRow} testID={`payment-${p.id}`}>
              <View style={[styles.payIcon, { backgroundColor: p.online ? palette.infoSoft : palette.successSoft }]}>
                <MaterialCommunityIcons name={(p.method === 'cash' ? 'cash' : p.online ? 'web' : 'cellphone') as never} size={20} color={p.online ? palette.info : palette.success} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyMedium" style={{ fontWeight: '700' }}>
                  {formatXAF(p.amount)} · {methodLabel(t, p)}
                </Text>
                <Text variant="bodySmall" testID={`payment-${p.id}-by`}>
                  {collectedText(t, p)} · {t('sfile.at_time', { date: formatDateTime(p.paid_at ?? p.recorded_at) })}
                </Text>
                {p.captured_at && p.captured_at.slice(0, 16) !== (p.paid_at ?? '').slice(0, 16) ? (
                  <Text variant="bodySmall" style={styles.muted}>
                    {t('sfile.captured_offline', { date: formatDateTime(p.captured_at) })}
                  </Text>
                ) : null}
                <Text variant="bodySmall" style={styles.muted}>
                  {p.allocations.map((a) => `${a.label} ${formatXAF(a.amount)}`).join(' · ')}
                  {p.reference ? ` · ${t('payment.reference')} ${p.reference}` : ''}
                  {p.receipt ? ` · ${t('payment.receipt')} ${p.receipt.number}` : ''}
                </Text>
                {p.note ? (
                  <Text variant="bodySmall" style={styles.muted}>
                    « {p.note} »
                  </Text>
                ) : null}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                {p.status !== 'paid' ? <StatusChip label={t(`sfile.pay_status.${p.status}`)} color={statusColor[p.status]} /> : null}
                {p.status === 'paid' ? (
                  <ReceiptDownloadButton compact paymentId={p.receipt_payment_id} testID={'payment-' + p.id + '-receipt'} />
                ) : null}
                {onVoided && p.status === 'paid' && !p.online ? <VoidPaymentButton payment={p} onVoided={onVoided} /> : null}
              </View>
            </View>
          ))}
        </View>
      ))}
    </Panel>
  );
}

// ---------------------------------------------------------------------------------------------
// School: grades, upcoming exams
// ---------------------------------------------------------------------------------------------
function moduleLabel(t: TFunction, m: string | null) {
  return m ? t(`assess.module.${m}`, { defaultValue: m }) : '';
}

export function GradesPanel({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  const byClass = new Map<string, StudentFile['grades']>();
  for (const g of f.grades) byClass.set(g.class, [...(byClass.get(g.class) ?? []), g]);
  return (
    <Panel title={t('sfile.grades')} icon="chart-box-outline" testID="file-grades" right={<Text style={{ fontWeight: '700' }}>{pct(averagePct(f.grades))}</Text>}>
      {f.grades.length === 0 ? <Text variant="bodySmall">{t('sfile.no_grades')}</Text> : null}
      {[...byClass.entries()].map(([cls, gs]) => (
        <View key={cls} style={{ gap: 4 }}>
          <Text variant="labelLarge">
            {cls} · {t('sfile.average', { pct: pct(averagePct(gs)) })}
          </Text>
          {gs.map((g, i) => (
            <View key={i} style={styles.gradeRow}>
              <Text variant="bodySmall" style={[styles.muted, { width: 82 }]}>
                {formatDate(g.date)}
              </Text>
              <Text variant="bodyMedium" style={{ flex: 1 }} numberOfLines={2}>
                {g.assessment}
                {g.module ? ` · ${moduleLabel(t, g.module)}` : ''}
              </Text>
              <Text variant="bodyMedium" style={{ fontWeight: '700', color: g.pct >= 60 ? palette.success : palette.danger }}>
                {Number(g.score)}/{Number(g.max_score)}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </Panel>
  );
}

export function UpcomingExams({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  return (
    <Panel title={t('sfile.upcoming_exams')} icon="calendar-star" testID="file-upcoming-exams">
      {f.upcoming_exams.length === 0 ? <Text variant="bodySmall">{t('sfile.no_upcoming')}</Text> : null}
      {f.upcoming_exams.map((e, i) => (
        <View key={i} style={styles.gradeRow}>
          <MaterialCommunityIcons name="calendar" size={18} color={palette.brand} />
          <Text variant="bodyMedium" style={{ flex: 1, fontWeight: '600' }}>
            {e.title}
          </Text>
          <Text variant="bodySmall" style={styles.muted}>
            {formatDate(e.date)}
            {e.time ? ` ${formatTime(e.time)}` : ''}
            {e.class ? ` · ${e.class}` : ''}
            {e.room ? ` · ${e.room}` : ''} · {t(`sfile.exam_source.${e.source}`)}
          </Text>
        </View>
      ))}
    </Panel>
  );
}

// ---------------------------------------------------------------------------------------------
// Exams and certificates
// ---------------------------------------------------------------------------------------------
const MODULES = ['lesen', 'horen', 'schreiben', 'sprechen'] as const;

export function ExamResults({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  return (
    <Panel title={t('sfile.exam_results')} icon="trophy-outline" testID="file-exam-results">
      {f.exam_results.length === 0 ? <Text variant="bodySmall">{t('sfile.no_exam_results')}</Text> : null}
      {f.exam_results.map((r) => (
        <View key={r.id} style={styles.examRow} testID={`exam-result-${r.id}`}>
          <View style={styles.courseHead}>
            <Text variant="bodyMedium" style={{ flex: 1, fontWeight: '700' }}>
              {r.level} · {r.kind === 'official' ? (r.provider ?? t('exams.official')).toUpperCase() : t('sfile.centre_exam')} · {formatDate(r.date)}
            </Text>
            {r.passed != null ? <StatusChip label={r.passed ? t('exams.passed') : t('exams.failed')} color={r.passed ? palette.success : palette.danger} /> : null}
          </View>
          {MODULES.every((m) => r[m] == null) ? (
            <Text variant="bodySmall" style={styles.muted}>
              {t('sdetails.prior_label')}
            </Text>
          ) : (
          <View style={styles.kvGrid}>
            {MODULES.map((m) => (
              <KeyValue key={m} label={t(`exams.module.${m}`)} value={r[m] == null ? '–' : `${Number(r[m])}/${Number(r.max_per_module)}`} />
            ))}
            <KeyValue label={t('sfile.total')} value={`${Number(r.total)}/${Number(r.max_total)}`} />
          </View>
          )}
        </View>
      ))}
    </Panel>
  );
}

const certColor = { draft: palette.warning, issued: palette.success, replaced: palette.muted, revoked: palette.danger };

export function CertificatesPanel({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  return (
    <Panel
      title={t('certs.title')}
      icon="certificate-outline"
      testID="file-certificates"
      right={
        <Button compact onPress={() => router.push('/certificates')}>
          {t('sfile.open_list')}
        </Button>
      }
    >
      {f.certificates.length === 0 ? <Text variant="bodySmall">{t('certs.none')}</Text> : null}
      {f.certificates.map((c) => (
        <View key={c.id} style={styles.gradeRow} testID={`file-cert-${c.id}`}>
          <MaterialCommunityIcons name="certificate" size={20} color={certColor[c.status]} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
              {c.level}
              {c.class ? ` · ${c.class}` : ''} · {c.status === 'draft' ? t('certs.not_numbered') : c.number}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>
              {c.issued_at ? t('sfile.issued_on', { date: formatDate(c.issued_at), by: c.approved_by ?? '' }) : t('sfile.prepared_on', { date: formatDate(c.created_at) })}
            </Text>
            {c.open_fees ? (
              <Text variant="bodySmall" style={{ color: palette.danger }} testID={`file-cert-${c.id}-unpaid`}>
                {t('sfile.cert_waits_payment', { amount: formatXAF(c.open_fees) })}
              </Text>
            ) : null}
          </View>
          <StatusChip label={t(`certs.status.${c.status}`)} color={certColor[c.status]} />
        </View>
      ))}
    </Panel>
  );
}

// ---------------------------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------------------------
export function AttendancePanel({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  const a = f.attendance;
  return (
    <>
      <StatGrid>
        <StatCard label={t('sfile.attendance_rate')} value={pct(a.rate)} icon="percent" tone={a.rate == null ? undefined : a.rate >= 80 ? 'good' : a.rate >= 60 ? 'warn' : 'bad'} testID="att-rate" />
        <StatCard label={t('attendance.present')} value={a.present} icon="check" tone="good" />
        <StatCard label={t('attendance.late')} value={a.late} icon="clock-alert-outline" tone="warn" />
        <StatCard label={t('attendance.absent')} value={a.absent} icon="close" tone="bad" testID="att-absent" />
        <StatCard label={t('attendance.excused')} value={a.excused} icon="file-document-check-outline" />
      </StatGrid>
      <Panel title={t('sfile.per_course')} icon="google-classroom">
        {f.courses.map((c) => (
          <View key={c.enrolment_id} style={styles.gradeRow}>
            <Text variant="bodyMedium" style={{ flex: 1 }}>
              {courseTitle(t, c)}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>
              {t('sfile.att_line', { present: c.attendance.present, sessions: c.attendance.sessions, absent: c.attendance.absent, excused: c.attendance.excused })}
            </Text>
            <Text variant="bodyMedium" style={{ fontWeight: '700', minWidth: 56, textAlign: 'right' }}>
              {pct(c.attendance.rate)}
            </Text>
          </View>
        ))}
      </Panel>
      <Panel title={t('sfile.att_records')} icon="format-list-checks" testID="att-records">
        {a.records.length === 0 ? <Text variant="bodySmall">{t('sfile.no_attendance')}</Text> : null}
        {a.records.map((r, i) => (
          <View key={i} style={styles.gradeRow}>
            <View style={[styles.dot, { backgroundColor: attendanceColor[r.status] }]} />
            <Text variant="bodySmall" style={{ width: 120 }}>
              {formatDate(r.date)} {formatTime(r.start)}
            </Text>
            <Text variant="bodySmall" style={{ flex: 1 }} numberOfLines={1}>
              {r.class}
              {r.topic ? ` · ${r.topic}` : ''}
              {r.note ? ` · ${r.note}` : ''}
            </Text>
            <Text variant="labelMedium" style={{ color: attendanceColor[r.status] }}>
              {t(`attendance.${r.status}`)}
            </Text>
          </View>
        ))}
      </Panel>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// History (audit log of this student)
// ---------------------------------------------------------------------------------------------
const HISTORY_ICON: Record<string, string> = {
  memberships: 'account-plus-outline',
  enrolments: 'google-classroom',
  fees: 'receipt-text-outline',
  payment_batches: 'cash-check',
  payments: 'cash-check',
  payment_blocks: 'lock-outline',
  certificates: 'certificate-outline',
  exam_results: 'trophy-outline',
  guardianships: 'account-child-outline',
  documents: 'file-document-outline',
  student_transfers: 'swap-horizontal',
  case_files: 'briefcase-outline',
  student_details: 'card-account-details-outline',
};

const amount = (v: unknown) => (v == null ? '' : formatXAF(Number(v)));

export function historyText(t: TFunction, h: FileHistoryEntry): string {
  const d = h.data ?? {};
  const st = (s: unknown) => t(`students.enrolment_status.${String(s)}`, { defaultValue: String(s ?? '') });
  if (h.action === 'block') return t('sfile.h.block');
  if (h.action === 'unblock') return t('sfile.h.unblock');
  switch (h.table) {
    case 'memberships':
      return h.action === 'create' ? t('sfile.h.registered') : t('sfile.h.account_status', { status: t(`staff.status.${String(d.status)}`, { defaultValue: String(d.status ?? '') }) });
    case 'enrolments':
      if (h.action === 'create') return t('sfile.h.enrolled', { class: d.class ?? '' });
      if (h.action === 'soft_delete') return t('sfile.h.unenrolled', { class: d.class ?? '' });
      return t('sfile.h.enrolment_status', { class: d.class ?? '', from: st(d.old_status), to: st(d.status) });
    case 'fees':
      if (h.action === 'create') return t('sfile.h.fee_added', { label: d.label ?? '', amount: amount(d.amount) });
      if (h.action === 'soft_delete') return t('sfile.h.fee_removed', { label: d.label ?? '' });
      if (d.old_amount !== d.amount) return t('sfile.h.fee_amount', { label: d.label ?? '', from: amount(d.old_amount), to: amount(d.amount) });
      if (d.old_due_date !== d.due_date) return t('sfile.h.fee_due', { label: d.label ?? '', from: formatDate(String(d.old_due_date)), to: formatDate(String(d.due_date)) });
      return t('sfile.h.fee_changed', { label: d.label ?? '' });
    case 'payment_batches':
    case 'payments':
      if (h.action === 'create') return t('sfile.h.payment', { amount: amount(d.amount), method: t(`payment.method_${String(d.method)}`, { defaultValue: String(d.method ?? '') }) });
      if (h.action === 'soft_delete') return t('sfile.h.payment_removed', { amount: amount(d.amount) });
      return t('sfile.h.payment_changed', { amount: amount(d.amount) });
    case 'payment_blocks':
      return d.lifted ? t('sfile.h.unblock') : t('sfile.h.block');
    case 'certificates':
      if (h.action === 'create') return t('sfile.h.cert_draft', { level: d.level ?? '' });
      return t('sfile.h.cert_status', { level: d.level ?? '', status: t(`certs.status.${String(d.status)}`, { defaultValue: String(d.status ?? '') }) });
    case 'exam_results':
      return t('sfile.h.exam_result', { level: d.level ?? '' });
    case 'guardianships':
      return h.action === 'soft_delete' ? t('sfile.h.guardian_removed', { name: d.name ?? '' }) : t('sfile.h.guardian', { name: d.name ?? '' });
    case 'documents':
      return h.action === 'soft_delete' ? t('sfile.h.doc_removed', { title: d.title ?? '' }) : t('sfile.h.doc_added', { title: d.title ?? '' });
    case 'student_details':
      return t('sfile.h.details');
    case 'student_transfers':
      return t('sfile.h.transfer');
    case 'case_files':
      return t('sfile.h.case');
    default:
      return `${t(`audit.action.${h.action}`, { defaultValue: h.action })} · ${t(`audit.table.${h.table}`, { defaultValue: h.table })}`;
  }
}

export function Timeline({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  return (
    <Panel title={t('sfile.timeline')} icon="timeline-clock-outline" testID="file-timeline">
      {f.history.length === 0 ? <Text variant="bodySmall">{t('sfile.no_history')}</Text> : null}
      {f.history.map((h, i) => (
        <View key={i} style={styles.timelineRow} testID={`timeline-${h.table}`}>
          <View style={styles.timelineIcon}>
            <MaterialCommunityIcons name={(HISTORY_ICON[h.table] ?? 'circle-small') as never} size={18} color={palette.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyMedium">{historyText(t, h)}</Text>
            <Text variant="bodySmall" style={styles.muted}>
              {formatDateTime(h.at)}
              {h.actor ? ` · ${h.actor}` : ` · ${t('sfile.system')}`}
              {h.reason ? ` · « ${h.reason} »` : ''}
            </Text>
          </View>
        </View>
      ))}
    </Panel>
  );
}

// ---------------------------------------------------------------------------------------------
// Family and teaching staff
// ---------------------------------------------------------------------------------------------
export function GuardianContacts({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  return (
    <Panel title={t('sfile.guardians')} icon="account-child-outline" testID="file-guardians">
      {f.guardians.length === 0 ? <Text variant="bodySmall">{t('sfile.no_guardians')}</Text> : null}
      {f.guardians.map((g) => (
        <View key={g.id} style={styles.personRow} testID={`file-guardian-${g.id}`}>
          <View style={{ flex: 1 }}>
            <Text variant="labelSmall" style={styles.muted}>
              {t(`parents.relation.${g.relation}`)}
              {g.status === 'pending_consent' ? ` · ${t('sfile.pending_consent')}` : ''}
            </Text>
            <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
              {g.name}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>
              {[g.phone, g.email, g.sees_finance ? t('sfile.sees_finance') : null].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <ContactButtons phone={g.phone} testID={`file-guardian-${g.id}`} />
        </View>
      ))}
    </Panel>
  );
}

export function TeachingStaff({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  const active = f.courses.filter((c) => c.status === 'active');
  return (
    <Panel title={t('sfile.teaching_staff')} icon="human-male-board" testID="file-teaching-staff">
      {active.length === 0 ? <Text variant="bodySmall">{t('sfile.no_active_course')}</Text> : null}
      {active.map((c) => (
        <View key={c.enrolment_id} style={{ gap: 4 }}>
          <Text variant="labelLarge">{courseTitle(t, c)}</Text>
          <PersonRow label={t('sfile.teacher')} person={c.teacher} />
          {c.tutors.map((p) => (
            <PersonRow key={p.id} label={t('roles.tutor')} person={p} />
          ))}
        </View>
      ))}
    </Panel>
  );
}

/** Small alert lines for the overview (overdue, block, absences, certificate waiting for payment). */
export function FileAlerts({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  const items: { icon: string; color: string; text: string; testID: string }[] = [];
  if (f.block) items.push({ icon: 'lock-outline', color: palette.danger, text: t('sfile.alert_blocked', { date: formatDate(f.block.blocked_at) }), testID: 'alert-blocked' });
  if (f.balance && f.balance.overdue_amount > 0)
    items.push({
      icon: 'alert-circle-outline',
      color: palette.danger,
      text: t('sfile.alert_overdue', { amount: formatXAF(f.balance.overdue_amount), date: formatDate(f.balance.oldest_overdue_date) }),
      testID: 'alert-overdue',
    });
  if (f.attendance.absent_30 >= 3) items.push({ icon: 'account-cancel-outline', color: palette.warning, text: t('sfile.alert_absences', { count: f.attendance.absent_30 }), testID: 'alert-absences' });
  for (const c of f.certificates.filter((x) => x.open_fees))
    items.push({ icon: 'certificate-outline', color: palette.warning, text: t('sfile.cert_waits_payment', { amount: formatXAF(c.open_fees!) }), testID: `alert-cert-${c.id}` });
  if (!items.length) return null;
  return (
    <View style={{ gap: spacing.sm }} testID="file-alerts">
      {items.map((a) => (
        <View key={a.testID} style={[styles.alert, { borderColor: a.color, backgroundColor: `${a.color}12` }]} testID={a.testID}>
          <MaterialCommunityIcons name={a.icon as never} size={20} color={a.color} />
          <Text variant="bodyMedium" style={{ flex: 1, color: palette.ink }}>
            {a.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { gap: spacing.sm, paddingVertical: 2 },
  tabsWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  tabOn: { backgroundColor: palette.brand, borderColor: palette.brand },
  tabText: { color: palette.ink, fontWeight: '600', fontSize: 14 },
  tabTextOn: { color: '#FFFFFF' },
  badge: { minWidth: 20, paddingHorizontal: 6, height: 20, borderRadius: 10, backgroundColor: palette.brandSoft, alignItems: 'center', justifyContent: 'center' },
  badgeOn: { backgroundColor: 'rgba(255,255,255,0.25)' },
  badgeText: { fontSize: 11, fontWeight: '700', color: palette.brand },
  badgeTextOn: { color: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center' },
  muted: { color: palette.muted },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
  people: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line, paddingTop: spacing.sm, gap: 2 },
  kv: { minWidth: 120, flexGrow: 1, flexBasis: 120, gap: 2 },
  kvValue: { fontWeight: '600' },
  kvGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  courseHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  progress: { height: 6, borderRadius: 3, backgroundColor: palette.line },
  deadlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
  dayHead: { color: palette.muted, marginTop: spacing.xs },
  payRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingVertical: spacing.xs },
  payIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  gradeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4, flexWrap: 'wrap' },
  examRow: { gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
  dot: { width: 10, height: 10, borderRadius: 5 },
  timelineRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', paddingVertical: 4 },
  timelineIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: palette.brandSoft, alignItems: 'center', justifyContent: 'center' },
  alert: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
});

// ---------------------------------------------------------------------------------------------
// Registration details (address, situation, goal, contact person, notes)
// ---------------------------------------------------------------------------------------------
export function DetailsPanel({ f, canEdit }: { f: StudentFile; canEdit: boolean }) {
  const { t } = useTranslation();
  const d = f.details ?? {};
  const rows: [string, string | null | undefined, string?][] = [
    [t('sdetails.address'), [d.address, d.city].filter(Boolean).join(', ')],
    [t('sdetails.occupation'), [d.occupation ? t(`sdetails.occ.${d.occupation}`) : null, d.school_or_employer].filter(Boolean).join(' · ')],
    [t('sdetails.id_document'), d.id_type ? t(`sdetails.idt.${d.id_type}`) : null],
    [
      t('sdetails.goal_title'),
      [d.goal ? t(`sdetails.goal.${d.goal}`) : null, d.target_level, d.target_date ? t('sdetails.by_date', { date: formatDate(d.target_date) }) : null, d.goal_note].filter(Boolean).join(' · '),
      'details-goal-value',
    ],
    [t('sdetails.source'), d.source ? t(`sdetails.src.${d.source}`) : null],
    [t('sdetails.notes'), d.notes],
  ];
  const filled = rows.filter((r) => r[1]);
  return (
    <Panel
      title={t('sdetails.panel')}
      icon="card-account-details-outline"
      testID="file-details"
      right={
        canEdit ? (
          <Button compact icon="pencil" testID="details-edit" onPress={() => router.push(`/student/details/${f.student.id}`)}>
            {t('common.edit')}
          </Button>
        ) : undefined
      }
    >
      {filled.length === 0 ? (
        <Text variant="bodySmall" style={styles.muted}>
          {t('sdetails.none')}
        </Text>
      ) : null}
      <View style={styles.kvGrid}>
        {filled.map(([label, value, id]) => (
          <KeyValue key={label} label={label} value={value} testID={id} />
        ))}
      </View>
    </Panel>
  );
}

export function ContactPerson({ f }: { f: StudentFile }) {
  const { t } = useTranslation();
  const d = f.details;
  const contacts = [
    { key: 'file-contact-person', name: d?.contact_name, phone: d?.contact_phone, relation: d?.contact_relation },
    { key: 'file-secondary-contact', name: d?.secondary_contact_name, phone: d?.secondary_contact_phone, relation: d?.secondary_contact_relation },
  ].filter((contact) => contact.name || contact.phone);
  if (!contacts.length) return null;
  return (
    <Panel title={t('sdetails.contact')} icon="card-account-phone-outline" testID="file-contact-person">
      {contacts.map(({ key, name, phone, relation }) => (
        <View key={key} style={styles.personRow}>
          <View style={{ flex: 1 }}>
            <Text variant="labelSmall" style={styles.muted}>
              {relation ? t(`sdetails.rel.${relation}`) : t('sdetails.contact_name')}
            </Text>
            <Text variant="bodyMedium" style={{ fontWeight: '600' }}>{name}</Text>
            {phone ? <Text variant="bodySmall" style={styles.muted}>{phone}</Text> : null}
          </View>
          <ContactButtons phone={phone} testID={key} />
        </View>
      ))}
    </Panel>
  );
}
