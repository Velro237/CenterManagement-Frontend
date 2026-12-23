/** Student file for owner / front desk (loaded on demand: keeps the first download small). */
import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import type { DocumentRow } from '@/api/types';
import { listClasses } from '@/api/classes';
import { averagePct, type StudentFile } from '@/api/studentFile';
import { intakeRegister } from '@/api/intakes';
import { addFee, type StudentIdentity } from '@/api/students';
import { useActive, useModule, useSetting } from '@/auth/AuthProvider';
import { FeeStatusChip } from '@/components/finance';
import { AsyncView, ErrorView, Loading, Panel, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { LoginAccessButton } from '@/features/access/LoginAccess';
import { StudentCasesSection } from '@/features/cases/StudentCasesSection';
import { Picker } from '@/features/common/Picker';
import { FeesSection } from '@/features/finance/FeesSection';
import { TransferCard } from '@/features/gaps/TransferCard';
import { AvatarPicker } from '@/features/profile/AvatarPicker';
import { NoSmartphoneToggle } from '@/features/settings/NoSmartphoneToggle';
import { useRights } from '@/features/staff/useRights';
import { DocumentsSection } from '@/features/students/DocumentsSection';
import { GuardiansSection } from '@/features/students/GuardiansSection';
import { HistorySection } from '@/features/students/HistorySection';
import {
  AttendancePanel,
  CertificatesPanel,
  ContactButtons,
  ContactPerson,
  DetailsPanel,
  CourseCard,
  CourseDeadlines,
  ExamResults,
  FileAlerts,
  type FileTab,
  FileTabs,
  GradesPanel,
  GuardianContacts,
  PaymentHistory,
  TeachingStaff,
  Timeline,
  UpcomingExams,
} from '@/features/students/StudentFile';
import { WithdrawButton } from '@/features/students/WithdrawButton';
import { errorText } from '@/lib/errors';
import { formatDate, formatDateTime, formatXAF, isoDate } from '@/lib/format';
import { levelLabel, withLevel } from '@/lib/levels';
import { type AsyncState, useAsync } from '@/lib/useAsync';
import { palette, spacing } from '@/theme';

export const STAFF_TABS: FileTab[] = ['overview', 'school', 'attendance', 'exams', 'payments', 'family', 'history', 'documents'];

const pct = (n: number | null | undefined) => (n == null ? '–' : `${Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`);

export default function StaffFile({
  d,
  file,
  documents,
  tab,
  setTab,
  reload,
}: {
  d: StudentIdentity;
  file: AsyncState<StudentFile>;
  documents: AsyncState<DocumentRow[]>;
  tab: FileTab;
  setTab: (t: FileTab) => void;
  reload: () => void;
}) {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const rights = useRights();
  const deskPay = useModule('front_desk_payments') && rights.payments;
  const parentsModule = useModule('parents');
  const parentsPolicy = useSetting<string>('parents', 'none');
  const casesOn = useModule('contracts');
  const canEditStudents = rights.students;
  const [saving, setSaving] = useState(false);
  const [enrolOpen, setEnrolOpen] = useState(false);
  const classes = useAsync(() => listClasses(centreId!), [centreId], !!centreId && enrolOpen);
  const [classId, setClassId] = useState('');
  const [enrolError, setEnrolError] = useState<string | null>(null);
  const [feeOpen, setFeeOpen] = useState(false);
  const [fee, setFee] = useState({ type: 'exam', amount: '', label: '' });
  const [feeError, setFeeError] = useState<string | null>(null);
  // remount the fee list after an enrolment or an added fee
  const [feesKey, setFeesKey] = useState(0);
  const p = d.profile;
  const f = file.data;
  const b = f?.balance;
  const seesFinance = f?.sees_finance ?? (rights.finance || rights.fees || rights.payments);
  const activeCourses = (f?.courses ?? []).filter((c) => c.status === 'active');
  const availableClasses = (classes.data ?? []).filter((c) => c.status !== 'finished' && (!c.end_date || c.end_date >= isoDate()) && !activeCourses.some((a) => a.class_id === c.id));
  const nextExam = f?.upcoming_exams[0];
  const avg = f ? (activeCourses.find((c) => c.result?.running_pct != null)?.result?.running_pct ?? averagePct(f.grades)) : null;
  const nextDue = (f?.fees ?? []).find((x) => x.balance > 0);
  const tabs = STAFF_TABS.filter((k) => (k === 'payments' ? seesFinance : true));
  const badges: Partial<Record<FileTab, number>> = {
    documents: documents.data?.length,
    ...(f ? {
        school: f.courses.length,
        exams: f.exam_results.length + f.certificates.length,
        family: f.guardians.length,
    } : {}),
  };
  const changed = () => {
    setFeesKey((k) => k + 1);
    reload();
  };

  return (
    <>
      {/* ------------------------------------------------------------------ header */}
      <Panel testID="student-head">
        <View style={styles.headRow}>
          <AvatarPicker profileId={p.id} name={p.full_name} path={p.avatar_path} size={84} editable={canEditStudents} onChanged={reload} testID="student-avatar" />
          <View style={{ flex: 1, minWidth: 220, gap: 4 }}>
            <Text variant="headlineSmall" style={{ fontWeight: '800' }} testID="student-name">
              {p.full_name}
            </Text>
            <View style={styles.chips}>
              {d.membership?.student_number ? <StatusChip label={d.membership.student_number} color={palette.brand} /> : null}
              {b && b.total_due > 0 ? (
                <View testID="student-pay-status">
                  <FeeStatusChip status={b.balance <= 0 ? 'paid' : b.total_paid > 0 ? 'partial' : 'unpaid'} overdue={b.overdue_amount > 0} />
                </View>
              ) : null}
              {f?.block ? <StatusChip label={t('fees.blocked')} color={palette.danger} /> : null}
              {f?.student.no_smartphone ? <StatusChip label={t('students.no_smartphone')} color={palette.muted} /> : null}
              {!p.user_id ? <StatusChip label={t('sfile.no_login')} color={palette.muted} /> : null}
            </View>
            <View style={styles.contactRow}>
              <Text variant="bodyMedium" style={styles.muted}>
                {[p.phone, p.email].filter(Boolean).join(' · ') || t('sfile.no_contact')}
              </Text>
              <ContactButtons phone={p.phone} testID="student-contact" />
            </View>
          </View>
        </View>
        <View style={styles.facts}>
          <Fact label={t('sfile.registered')} value={formatDate(f?.student.registered_at ?? d.membership?.created_at)} testID="student-registered" />
          <Fact label={t('sfile.first_course')} value={formatDate(f?.student.first_enrolment ?? null)} />
          <Fact label={t('students.dob').split(' (')[0]} value={p.date_of_birth ? `${formatDate(p.date_of_birth)}${p.place_of_birth ? ` · ${p.place_of_birth}` : ''}` : '–'} />
          <Fact label={t('sfile.last_login')} value={f?.student.last_login ? formatDateTime(f.student.last_login) : '–'} />
        </View>
        <View style={styles.actions}>
          {deskPay && b && b.balance > 0 ? (
            <Button mode="contained" icon="cash-plus" testID="student-collect" onPress={() => router.push({ pathname: '/payment/collect', params: { studentId: p.id, name: p.full_name } })}>
              {t('fees.collect')}
            </Button>
          ) : null}
          {canEditStudents ? <Button mode="outlined" icon="plus" testID="student-enrol" onPress={() => { setClassId(''); setEnrolError(null); setEnrolOpen(true); }}>
            {t('students.enrol')}
          </Button> : null}
          {seesFinance && rights.fees ? (
            <Button mode="outlined" icon="receipt-text-plus-outline" testID="student-add-fee" onPress={() => setFeeOpen(true)}>
              {t('students.add_fee')}
            </Button>
          ) : null}
        </View>
      </Panel>

      {seesFinance && f ? (
        <StatGrid>
          <StatCard label={t('students.total_due')} value={formatXAF(b?.total_due ?? 0)} icon="receipt-text-outline" />
          <StatCard label={t('students.total_paid')} value={formatXAF(b?.total_paid ?? 0)} tone="good" icon="cash-check" />
          <StatCard
            testID="student-balance"
            label={t('students.balance')}
            value={formatXAF(b?.balance ?? 0)}
            tone={(b?.overdue_amount ?? 0) > 0 ? 'bad' : undefined}
            icon="cash-clock"
          />
        </StatGrid>
      ) : null}

      <FileTabs tabs={tabs} value={tab} onChange={setTab} badges={badges} />

      {tab !== 'documents' && file.error ? <ErrorView error={file.error} onRetry={file.reload} /> : null}
      {tab !== 'documents' && !f && !file.error ? <Loading /> : null}

      {/* ------------------------------------------------------------------ tabs */}
      {tab === 'overview' && f ? (
        <>
          <FileAlerts f={f} />
          <StatGrid>
            <StatCard label={t('sfile.attendance_rate')} value={pct(f.attendance.rate)} icon="calendar-check" tone={f.attendance.rate == null ? undefined : f.attendance.rate >= 80 ? 'good' : f.attendance.rate >= 60 ? 'warn' : 'bad'} />
            <StatCard label={t('sfile.result')} value={pct(avg)} icon="chart-line" tone={avg == null ? undefined : avg >= 60 ? 'good' : 'bad'} />
            <StatCard label={t('sfile.next_exam')} value={nextExam ? formatDate(nextExam.date) : '–'} icon="calendar-star" />
            {seesFinance ? (
              <StatCard testID="student-next-due" label={nextDue ? t('sfile.next_due_label', { label: nextDue.label ?? t(`fee.${nextDue.type}`) }) : t('sfile.next_due')} value={nextDue ? formatDate(nextDue.due_date) : '–'} icon="calendar-clock" tone={nextDue?.overdue ? 'bad' : undefined} />
            ) : null}
          </StatGrid>
          {activeCourses.length === 0 ? <Text style={styles.muted}>{t('sfile.no_active_course')}</Text> : null}
          {activeCourses.map((c) => (
            <CourseCard key={c.enrolment_id} c={c} showFees={seesFinance} />
          ))}
          {f.guardians.length ? <GuardianContacts f={f} /> : null}
          <ContactPerson f={f} />
          <DetailsPanel f={f} canEdit={canEditStudents} />
          {canEditStudents ? <Panel title={t('sfile.account')} icon="account-cog-outline" testID="student-admin">
            <NoSmartphoneToggle studentId={p.id} centreId={centreId!} />
            {p.phone || p.email ? (
              <View style={{ alignSelf: 'flex-start' }}>
                <LoginAccessButton profileId={p.id} centreId={centreId!} name={p.full_name} phone={p.phone} hasLogin={!!p.user_id} onDone={reload} testID="student-access" />
              </View>
            ) : null}
          </Panel> : null}
          {role === 'owner' ? <TransferCard centreId={centreId!} studentId={p.id} onDone={reload} /> : null}
        </>
      ) : null}

      {tab === 'school' && f ? (
        <>
          {f.courses.length === 0 ? <Text style={styles.muted}>{t('sfile.no_course')}</Text> : null}
          {f.courses.map((c) => (
            <CourseCard
              key={c.enrolment_id}
              c={c}
              showFees={seesFinance}
              action={c.status === 'active' && canEditStudents ? <WithdrawButton course={c} canCancelFees={!!rights.fees} onDone={changed} /> : null}
            />
          ))}
          <GradesPanel f={f} />
          <UpcomingExams f={f} />
        </>
      ) : null}

      {tab === 'attendance' && f ? <AttendancePanel f={f} /> : null}

      {tab === 'exams' && f ? (
        <>
          <UpcomingExams f={f} />
          <ExamResults f={f} />
          <CertificatesPanel f={f} />
        </>
      ) : null}

      {tab === 'payments' && seesFinance && f ? (
        <>
          {f ? <CourseDeadlines f={f} /> : null}
          <FeesSection
            key={feesKey}
            studentId={p.id}
            studentName={p.full_name}
            centreId={centreId!}
            enrolments={f.courses.map((course) => ({
              id: course.enrolment_id,
              label: withLevel(levelLabel(t, { code: course.level, level_key: course.level_key, language: course.language }), course.class),
            }))}
            onChanged={reload}
          />
          {f?.payments ? <PaymentHistory payments={f.payments} onVoided={role === 'owner' ? changed : undefined} /> : null}
          {casesOn ? <StudentCasesSection centreId={centreId!} studentId={p.id} /> : null}
        </>
      ) : null}

      {tab === 'family' && f ? (
        <>
          {parentsModule && parentsPolicy !== 'none' ? <GuardiansSection centreId={centreId!} studentId={p.id} /> : <GuardianContacts f={f} />}
          <ContactPerson f={f} />
          <TeachingStaff f={f} />
        </>
      ) : null}

      {tab === 'history' && f ? (
        <>
          <Timeline f={f} />
          <HistorySection centreId={centreId!} studentId={p.id} />
        </>
      ) : null}

      {tab === 'documents' && (
        <AsyncView state={documents}>
          {(docs) => <DocumentsSection centreId={centreId!} ownerProfileId={p.id} documents={docs} onChanged={documents.reload} />}
        </AsyncView>
      )}

      {/* ------------------------------------------------------------------ dialogs */}
      <Portal>
        <Dialog visible={enrolOpen && !!canEditStudents} dismissable={!saving} onDismiss={() => setEnrolOpen(false)}>
          <Dialog.Title>{t('students.enrol')}</Dialog.Title>
          <Dialog.Content>
            <Picker
              testID="enrol-class"
              label={t('common.class')}
              value={classId}
              onChange={setClassId}
              options={availableClasses.map((c) => ({ value: c.id, label: withLevel(levelLabel(t, c.level), c.name) }))}
            />
            {classes.loading ? <Loading /> : !classes.error && !availableClasses.length ? <HelperText type="info">{t('classes.no_classes')}</HelperText> : null}
            {classes.error ? <ErrorView error={classes.error} onRetry={classes.reload} /> : null}
            {enrolError ? (
              <HelperText type="error" testID="enrol-error">
                {enrolError}
              </HelperText>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={saving} onPress={() => setEnrolOpen(false)}>{t('common.cancel')}</Button>
            <Button
              testID="enrol-confirm"
              loading={saving} disabled={saving || !availableClasses.some((c) => c.id === classId) || classes.loading || !!classes.error}
              onPress={async () => {
                if (saving) return;
                setSaving(true);
                setEnrolError(null);
                try {
                  const r = await intakeRegister(classId, p.id);
                  setClassId('');
                  changed();
                  // full or closed batch: the student is on the waiting list, the dialog says so
                  if (r.waitlisted) setEnrolError(t('intake.waitlisted', { position: r.position }));
                  else setEnrolOpen(false);
                } catch (e) {
                  setEnrolError(errorText(t, e));
                } finally {
                  setSaving(false);
                }
              }}
            >
              {t('common.confirm')}
            </Button>
          </Dialog.Actions>
        </Dialog>
        <Dialog visible={feeOpen && !!rights.fees} dismissable={!saving} onDismiss={() => setFeeOpen(false)}>
          <Dialog.Title>{t('students.add_fee')}</Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            <Picker
              label={t('students.document_type')}
              value={fee.type}
              onChange={(v) => setFee((x) => ({ ...x, type: v }))}
              options={['exam', 'registration', 'book', 'course', 'other'].map((v) => ({ value: v, label: t(`fee.${v}`) }))}
            />
            <TextInput mode="outlined" label={t('payment.amount')} keyboardType="number-pad" value={fee.amount} onChangeText={(v) => setFee((x) => ({ ...x, amount: v.replace(/\D/g, '') }))} />
            <TextInput mode="outlined" label={t('common.label')} value={fee.label} onChangeText={(v) => setFee((x) => ({ ...x, label: v }))} />
            {feeError ? <HelperText type="error">{feeError}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={saving} onPress={() => setFeeOpen(false)}>{t('common.cancel')}</Button>
            <Button
              loading={saving} disabled={saving || Number(fee.amount) <= 0 || !Number.isSafeInteger(Number(fee.amount))}
              onPress={async () => {
                if (saving) return;
                setSaving(true);
                setFeeError(null);
                try {
                  await addFee(centreId!, p.id, fee.type, Number(fee.amount), fee.label || t(`fee.${fee.type}`), isoDate());
                  setFeeOpen(false);
                  setFee({ type: 'exam', amount: '', label: '' });
                  changed();
                } catch (e) {
                  setFeeError(errorText(t, e));
                } finally {
                  setSaving(false);
                }
              }}
            >
              {t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

function Fact({ label, value, testID }: { label: string; value: string; testID?: string }) {
  return (
    <View style={styles.fact} testID={testID}>
      <Text variant="labelSmall" style={styles.muted}>
        {label}
      </Text>
      <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
        {value || '–'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, flexWrap: 'wrap' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  muted: { color: palette.muted },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line, paddingTop: spacing.md },
  fact: { flexGrow: 1, flexBasis: 150, gap: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
