import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Divider, List, Text } from 'react-native-paper';

import type { StaffRow } from '@/api/admin';
import { payslipPdf } from '@/api/polish';
import { absenceCover, employmentPayload, getStaffDetail, setStaffEmployment, type StaffDetail, type StaffSession } from '@/api/staff';
import { useActive, useAuth, useFeature } from '@/auth/AuthProvider';
import { AsyncView, Panel, Screen, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { CourseStatusChip } from '@/features/classes/CourseStatusChip';
import { AvatarPicker } from '@/features/profile/AvatarPicker';
import { EmploymentForm, type EmploymentFields, employmentFields } from '@/features/staff/EmploymentForm';
import { slotsText } from '@/features/scheduling/ConflictDialog';
import { useRight } from '@/features/staff/useRights';
import { AssignTeacher } from '@/features/staff/AssignTeacher';
import { PersonalDataPanel } from '@/features/staff/PersonalData';
import { StaffActions } from '@/features/staff/StaffActions';
import { errorText } from '@/lib/errors';
import { formatDate, formatDateTime, formatTime, formatXAF } from '@/lib/format';
import { openUrlFrom } from '@/lib/open';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { palette, spacing } from '@/theme';

function Field({ label, value, testID }: { label: string; value: string; testID?: string }) {
  return (
    <View style={styles.field}>
      <Text variant="bodySmall" style={styles.muted}>
        {label}
      </Text>
      <Text variant="bodyLarge" testID={testID}>
        {value}
      </Text>
    </View>
  );
}

/** Status of a past session plus who covered it and whether it fell into an absence. */
function sessionLine(t: TFunction, s: StaffSession): string {
  const parts = [`${formatDate(s.date)} · ${formatTime(s.start_time)}–${formatTime(s.end_time)}`, t(`staff.session_status.${s.status}`, { defaultValue: s.status })];
  if (s.absent) parts.push(t('staff.absences.absent'));
  if (s.cover === 'covered') parts.push(t('staff.absences.covered_by', { name: s.other_name ?? '?' }));
  else if (s.cover === 'gave') parts.push(t('staff.absences.covering', { name: s.other_name ?? '?' }));
  else if (s.absent && s.status !== 'cancelled') parts.push(t('staff.absences.no_cover'));
  return parts.join(' · ');
}

function AbsencesPanel({ d }: { d: StaffDetail }) {
  const { t } = useTranslation();
  const upcoming = d.absences.filter((a) => a.upcoming).length;
  return (
    <Panel
      title={upcoming ? `${t('staff.absences.title')} · ${t('staff.absences.upcoming_n', { count: upcoming })}` : t('staff.absences.title')}
      icon="calendar-remove"
      testID="staff-absences"
      right={
        <Button compact icon="calendar-edit" onPress={() => router.push(`/availability?profile=${d.profile_id}`)} testID="staff-absences-manage">
          {t('staff.absences.manage')}
        </Button>
      }
    >
      {d.absences.length === 0 ? (
        <Text variant="bodySmall" style={styles.muted} testID="staff-absences-none">
          {t('staff.absences.none')}
        </Text>
      ) : (
        d.absences.map((a, i) => {
          const c = absenceCover(a);
          return (
            <View key={a.id} testID={`staff-absence-${a.id}`}>
              {i ? <Divider /> : null}
              <View style={styles.payRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="titleSmall">
                    {formatDate(a.date_from)}
                    {a.date_to !== a.date_from ? ` → ${formatDate(a.date_to)}` : ''}
                    {a.start_time ? ` · ${a.start_time}–${a.end_time}` : ` · ${t('planning.whole_day')}`}
                  </Text>
                  <Text variant="bodySmall" style={styles.muted}>
                    {[
                      a.reason,
                      c.total
                        ? [
                            t('staff.absences.sessions_n', { count: c.total }),
                            c.covered ? t('staff.absences.covered_n', { count: c.covered }) : null,
                            c.cancelled ? t('staff.absences.cancelled_n', { count: c.cancelled }) : null,
                            c.open ? t('staff.absences.open_n', { count: c.open }) : null,
                          ]
                            .filter(Boolean)
                            .join(', ')
                        : t('staff.absences.no_sessions'),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  {a.sessions.map((s) => (
                    <Text key={s.id} variant="bodySmall" testID={`staff-absence-session-${s.id}`} style={{ color: s.status !== 'cancelled' && !s.substitute_name ? palette.danger : palette.muted }}>
                      {`${formatDate(s.date)} ${formatTime(s.start_time)}–${formatTime(s.end_time)} · ${s.class_name} · ${
                        s.status === 'cancelled'
                          ? t('staff.session_status.cancelled')
                          : s.substitute_name
                            ? t('staff.absences.covered_by', { name: s.substitute_name })
                            : t('staff.absences.no_cover')
                      }`}
                    </Text>
                  ))}
                </View>
                <StatusChip
                  label={a.upcoming ? t('staff.absences.upcoming') : t('staff.absences.past')}
                  color={a.upcoming ? (c.open ? palette.danger : palette.warning) : palette.muted}
                />
              </View>
            </View>
          );
        })
      )}
    </Panel>
  );
}

function EmploymentPanel({ d, onSaved }: { d: StaffDetail; onSaved: () => void }) {
  const { t } = useTranslation();
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState<EmploymentFields>(() => employmentFields(d.employment, d.hourly_rate, d.role, d.work_hours ?? []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const e = d.employment;
  const hourly = (e?.pay_type ?? (d.hourly_rate != null ? 'hourly' : 'monthly')) === 'hourly' && (d.role === 'teacher' || d.role === 'tutor');
  const save = async () => {
    setError(null);
    let p;
    try {
      // hours unticked: remove the stored ones
      p = employmentPayload({ ...v, work_hours: v.work_hours ?? (d.work_hours?.length ? [] : undefined) }, d.role);
    } catch (x) {
      setError(t(`employment.invalid.${(x as Error).message}`));
      return;
    }
    setBusy(true);
    try {
      await setStaffEmployment(d.membership_id, p);
      setEdit(false);
      onSaved();
    } catch (x) {
      setError(errorText(t, x));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel
      title={t('employment.title')}
      icon="briefcase-outline"
      testID="staff-employment"
      right={
        !edit ? (
          <Button compact icon="pencil" onPress={() => { setV(employmentFields(d.employment, d.hourly_rate, d.role, d.work_hours ?? [])); setEdit(true); }} testID="emp-edit">
            {t('common.edit')}
          </Button>
        ) : undefined
      }
    >
      {edit ? (
        <>
          <EmploymentForm value={v} onChange={setV} role={d.role} showEnd error={error} />
          <View style={styles.rowWrap}>
            <Button mode="contained" icon="content-save-outline" loading={busy} disabled={busy} onPress={() => void save()} testID="emp-save">
              {t('common.save')}
            </Button>
            <Button onPress={() => setEdit(false)} disabled={busy}>
              {t('common.cancel')}
            </Button>
          </View>
        </>
      ) : (
        <View style={styles.fields}>
          <Field label={t('employment.job_title')} value={e?.job_title || '—'} />
          <Field label={t('employment.start_date')} value={e?.start_date ? formatDate(e.start_date) : formatDate(d.member_since)} testID="staff-start-date" />
          <Field label={t('employment.contract_type_label')} value={e?.contract_type ? t(`employment.contract_type.${e.contract_type}`) : '—'} testID="staff-contract-type" />
          {e?.end_date ? <Field label={e.contract_type === 'permanent' ? t('employment.last_day') : t('employment.contract_end')} value={formatDate(e.end_date)} testID="staff-contract-end" /> : null}
          <Field
            label={t('employment.work_time_label')}
            value={e ? t(`employment.work_time.${e.work_time}`) + (e.weekly_hours ? ` · ${t('employment.hours_week', { hours: Number(e.weekly_hours) })}` : '') : '—'}
            testID="staff-work-time"
          />
          {d.work_hours?.length ? <Field label={t('employment.concrete_hours')} value={slotsText(d.work_hours)} testID="staff-work-hours" /> : null}
          <Field
            label={hourly ? t('employment.hourly_rate') : t('employment.monthly_salary')}
            value={hourly ? (d.hourly_rate != null ? t('employment.per_hour', { amount: formatXAF(d.hourly_rate) }) : t('employment.not_set')) : e?.monthly_salary != null ? t('employment.per_month', { amount: formatXAF(e.monthly_salary) }) : t('employment.not_set')}
            testID="staff-salary"
          />
          {d.practice_rate != null ? <Field label={t('employment.practice_rate')} value={t('employment.per_hour', { amount: formatXAF(d.practice_rate) })} /> : null}
          {e?.notes ? <Field label={t('employment.notes')} value={e.notes} /> : null}
        </View>
      )}
    </Panel>
  );
}

function StaffFile({ d, reload }: { d: StaffDetail; reload: () => void }) {
  const { t } = useTranslation();
  const { centreId, membership } = useActive();
  const canAssign = useRight('teachers');
  const { organisations } = useAuth();
  const payrollOn = useFeature('payroll');
  const canManageOwners = !membership?.organisation_id || organisations.some((o) => o.id === membership.organisation_id);
  const row: StaffRow = {
    membership_id: d.membership_id,
    profile_id: d.profile_id,
    full_name: d.full_name,
    phone: d.phone,
    email: d.email,
    role: d.role,
    status: d.status,
    has_account: d.has_account,
    is_me: d.is_me,
    open_classes: d.open_classes,
    rights: d.rights,
  };
  const a = d.activity;
  return (
    <>
      <Panel testID="staff-head">
        <View style={styles.headRow}>
          <AvatarPicker profileId={d.profile_id} name={d.full_name} path={d.avatar_path} onChanged={reload} testID="staff-avatar" />
          <View style={{ flex: 1, minWidth: 200, gap: 4 }}>
            <Text variant="headlineSmall" style={{ fontWeight: '700' }} testID="staff-name">
              {d.full_name}
            </Text>
            <View style={styles.rowWrap}>
              <StatusChip label={t(`roles.${d.role}`)} color={palette.brand} />
              <StatusChip label={t(`staff.status.${d.status}`)} color={d.status === 'active' ? palette.success : palette.danger} />
            </View>
            <Text variant="bodyMedium" style={styles.muted}>
              {[d.phone, d.email].filter(Boolean).join(' · ')}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>
              {d.last_sign_in_at ? t('staff.last_sign_in', { date: formatDateTime(d.last_sign_in_at) }) : t('staff.never_signed_in')}
            </Text>
          </View>
        </View>
        {centreId ? <StaffActions s={row} canManageOwners={canManageOwners} onChanged={reload} onRemoved={() => router.back()} /> : null}
      </Panel>

      <PersonalDataPanel d={d} onSaved={reload} />

      {d.role !== 'director_viewer' ? <EmploymentPanel key={`${d.employment?.updated_at ?? 'none'}${JSON.stringify(d.work_hours)}`} d={d} onSaved={reload} /> : null}

      <Panel title={t('staff.activity.title')} icon="chart-timeline-variant" testID="staff-activity">
        <StatGrid>
          <StatCard label={t('staff.activity.sessions')} value={a.sessions_month} icon="calendar-check" />
          <StatCard label={t('staff.activity.hours')} value={`${Number(a.hours_month)} h`} icon="clock-outline" />
          {d.role === 'front_desk' || a.payments_month ? <StatCard label={t('staff.activity.payments')} value={`${a.payments_month} · ${formatXAF(a.payments_month_amount)}`} icon="cash-register" /> : null}
        </StatGrid>
        {a.last_sessions.length ? (
          <>
            <Text variant="labelLarge" style={{ marginTop: spacing.md }}>
              {t('staff.activity.last_sessions')}
            </Text>
            {a.last_sessions.map((s) => (
              <List.Item
                key={s.id}
                title={s.class_name}
                testID={`staff-session-${s.id}`}
                description={sessionLine(t, s)}
                descriptionNumberOfLines={2}
                left={(p) =>
                  s.absent || s.cover === 'covered' ? (
                    <List.Icon {...p} icon={s.cover === 'covered' ? 'account-switch' : 'calendar-remove'} color={s.cover === 'covered' || s.status === 'cancelled' ? palette.warning : palette.danger} />
                  ) : (
                    <List.Icon {...p} icon={s.cover === 'gave' ? 'account-arrow-right' : s.kind === 'practice' ? 'account-school-outline' : 'human-male-board'} />
                  )
                }
              />
            ))}
          </>
        ) : null}
        {a.recent.length ? (
          <>
            <Text variant="labelLarge" style={{ marginTop: spacing.md }}>
              {t('staff.activity.recent')}
            </Text>
            {a.recent.map((r, i) => (
              <Text key={i} variant="bodySmall" style={styles.muted}>
                {formatDateTime(r.at)} · {t(`audit.action.${r.action}`, { defaultValue: r.action })}
                {r.table_name ? ` · ${t(`audit.table.${r.table_name}`, { defaultValue: r.table_name })}` : ''}
              </Text>
            ))}
          </>
        ) : null}
        {!a.last_sessions.length && !a.recent.length && !a.sessions_month ? (
          <Text variant="bodySmall" style={styles.muted}>
            {t('staff.activity.none')}
          </Text>
        ) : null}
      </Panel>

      {d.role === 'teacher' || d.role === 'tutor' || d.absences?.length ? <AbsencesPanel d={{ ...d, absences: d.absences ?? [] }} /> : null}

      {d.classes.length || d.role === 'teacher' || d.role === 'tutor' ? (
        <Panel title={t('staff.classes', { count: d.classes.length })} icon="google-classroom" testID="staff-classes" right={canAssign && centreId && d.role === 'teacher' && d.status === 'active' ? <AssignTeacher centreId={centreId} teacherId={d.profile_id} onSaved={reload} /> : undefined}>
          {d.classes.length === 0 ? (
            <Text variant="bodySmall" style={styles.muted}>
              {t('staff.no_classes')}
            </Text>
          ) : (
            d.classes.map((c) => (
              <List.Item
                key={c.id}
                testID={`staff-class-${c.id}`}
                title={c.name}
                description={`${t(`staff.as_role.${c.as_role}`)} · ${t('staff.students_count', { count: c.students })} · ${formatDate(c.start_date)} → ${formatDate(c.end_date)}${c.room ? ` · ${c.room}` : ''}`}
                left={(p) => <List.Icon {...p} icon="google-classroom" />}
                right={() => <CourseStatusChip start={c.start_date} end={c.end_date} />}
                onPress={() => router.push(`/class/${c.id}`)}
              />
            ))
          )}
        </Panel>
      ) : null}

      <Panel title={t('staff.payroll_history')} icon="cash-multiple" testID="staff-payroll-history" right={payrollOn ? <Button compact onPress={() => router.push('/payroll')}>{t('payroll.title')}</Button> : undefined}>
        {d.payroll.length === 0 ? (
          <Text variant="bodySmall" style={styles.muted}>
            {t('staff.no_payroll')}
          </Text>
        ) : (
          d.payroll.map((p, i) => (
            <View key={p.id}>
              {i ? <Divider /> : null}
              <View style={styles.payRow} testID={`staff-pay-${p.id}`}>
                <View style={{ flex: 1 }}>
                  <Text variant="titleSmall">
                    {formatDate(p.period_start)} → {formatDate(p.period_end)}
                  </Text>
                  <Text variant="bodySmall" style={styles.muted}>
                    {p.pay_type === 'monthly' ? t('employment.monthly_salary') : `${Number(p.hours)} h × ${formatXAF(p.rate)}`} · {t('payroll.net')} {formatXAF(p.net)}
                  </Text>
                </View>
                <StatusChip
                  label={p.paid_at ? t('payroll.paid', { date: formatDate(p.paid_at), method: t(`payroll.method.${p.paid_method ?? 'other'}`) }) : t(`payroll.status.${p.status}`)}
                  color={p.paid_at ? palette.success : p.status === 'final' ? palette.info : palette.warning}
                />
                <Button compact icon="file-pdf-box" onPress={() => void openUrlFrom(async () => (await payslipPdf(p.id)).url)}>
                  PDF
                </Button>
              </View>
            </View>
          ))
        )}
      </Panel>

      <Panel
        title={t('contracts.title')}
        icon="file-sign"
        testID="staff-contracts"
        right={
          <Button compact mode="contained-tonal" icon="plus" onPress={() => router.push(`/staff-contract/new?membership=${d.membership_id}`)} testID="staff-contract-new">
            {t('contracts.generate')}
          </Button>
        }
      >
        {d.contracts.length === 0 ? (
          <Text variant="bodySmall" style={styles.muted}>
            {t('contracts.none')}
          </Text>
        ) : (
          d.contracts.map((c) => (
            <List.Item
              key={c.id}
              testID={`staff-contract-${c.id}`}
              title={c.title}
              description={c.status === 'signed' && c.signed_on ? t('contracts.signed_on', { date: formatDate(c.signed_on) }) : t('contracts.draft_from', { date: formatDate(c.updated_at) })}
              left={(p) => <List.Icon {...p} icon={c.status === 'signed' ? 'file-check-outline' : 'file-edit-outline'} />}
              right={() => <StatusChip label={t(`contracts.status.${c.status}`)} color={c.status === 'signed' ? palette.success : palette.warning} />}
              onPress={() => router.push(`/staff-contract/${c.id}`)}
            />
          ))
        )}
      </Panel>
    </>
  );
}

/** Staff file for the owner: picture, actions, employment and pay, activity, classes, payroll history, contracts. */
export default function StaffMemberScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => getStaffDetail(String(id)), [id], !!id);
  useReloadOnReturn(state.reload, useFocusEffect);
  return (
    <Screen testID="staff-member-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: state.data?.full_name ?? t('staff.title') }} />
      <AsyncView state={state}>{(d) => <StaffFile d={d} reload={() => void state.reload()} />}</AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: palette.muted },
  headRow: { flexDirection: 'row', gap: spacing.lg, flexWrap: 'wrap', alignItems: 'center' },
  rowWrap: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap', alignItems: 'center' },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { minWidth: 180, flexGrow: 1, flexBasis: '30%', gap: 2 },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 8, flexWrap: 'wrap' },
});
