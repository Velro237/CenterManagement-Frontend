import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Checkbox, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import type { InviteRole } from '@/api/admin';
import type { Window } from '@/api/planning';
import { canBePaidHourly, type ContractType, type Employment, type PayType, type WorkTime, WORK_TIMES } from '@/api/staff';
import { DateInput } from '@/components/DateInput';
import { AddWindowButton, WindowsEditor } from '@/features/planning/WindowsEditor';
import { palette } from '@/theme';

export interface EmploymentFields {
  job_title: string;
  start_date: string;
  end_date: string;
  contract_type: ContractType;
  /** undefined = no concrete hours entered here (what is stored stays) */
  work_hours?: Window[];
  work_time: WorkTime;
  weekly_hours: string;
  pay_type: PayType;
  salary: string;
  rate: string;
  notes: string;
}

export function emptyEmployment(role: InviteRole | 'owner' = 'teacher'): EmploymentFields {
  return {
    job_title: '',
    start_date: '',
    end_date: '',
    contract_type: 'permanent',
    work_time: role === 'teacher' || role === 'tutor' ? 'part_time' : 'full_time',
    weekly_hours: '',
    pay_type: canBePaidHourly(role) ? 'hourly' : 'monthly',
    salary: '',
    rate: '',
    notes: '',
  };
}

export function employmentFields(e: Employment | null | undefined, hourlyRate: number | null | undefined, role: InviteRole | 'owner', hours: Window[] = []): EmploymentFields {
  if (!e) return { ...emptyEmployment(role), work_hours: hours.length ? hours : undefined, rate: hourlyRate != null ? String(hourlyRate) : '' };
  return {
    job_title: e.job_title ?? '',
    start_date: e.start_date ?? '',
    end_date: e.end_date ?? '',
    contract_type: e.contract_type ?? (e.end_date ? 'fixed_term' : 'permanent'),
    work_hours: hours.length ? hours : undefined,
    work_time: e.work_time,
    weekly_hours: e.weekly_hours != null ? String(Number(e.weekly_hours)) : '',
    pay_type: canBePaidHourly(role) ? e.pay_type : 'monthly',
    salary: e.monthly_salary != null ? String(e.monthly_salary) : '',
    rate: hourlyRate != null ? String(hourlyRate) : '',
    notes: e.notes ?? '',
  };
}

/** Job title, contract type (permanent / fixed term), start / end date, working time and optional concrete hours (full time, part time, flexible), monthly salary or hourly rate. */
export function EmploymentForm({ value, onChange, role, showEnd = false, error }: { value: EmploymentFields; onChange: (v: EmploymentFields) => void; role: InviteRole | 'owner'; showEnd?: boolean; error?: string | null }) {
  const { t } = useTranslation();
  const set = (p: Partial<EmploymentFields>) => onChange({ ...value, ...p });
  const hourly = canBePaidHourly(role) && value.pay_type === 'hourly';
  const digits = (v: string) => v.replace(/\D/g, '');
  return (
    <View style={{ gap: 8 }} testID="employment-form">
      <TextInput mode="outlined" label={t('employment.job_title')} placeholder={t('employment.job_title_ph')} value={value.job_title} onChangeText={(v) => set({ job_title: v })} testID="emp-job-title" />
      <Text variant="labelLarge" style={{ marginTop: 4 }}>
        {t('employment.contract_type_label')}
      </Text>
      <SegmentedButtons
        value={value.contract_type}
        // a new hire with a permanent contract has no end; when editing, an end date stays as the last working day
        onValueChange={(v) => set({ contract_type: v as ContractType, ...(v === 'permanent' && !showEnd ? { end_date: '' } : {}) })}
        buttons={(['permanent', 'fixed_term'] as const).map((c) => ({ value: c, label: t(`employment.contract_type.${c}`), testID: `emp-contract-${c}` }))}
      />
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <DateInput mode="outlined" style={{ flex: 1, minWidth: 160 }} label={t('employment.start_date')} value={value.start_date} onChangeText={(v) => set({ start_date: v })} testID="emp-start" />
        {showEnd || value.contract_type === 'fixed_term' ? (
          <DateInput mode="outlined" style={{ flex: 1, minWidth: 160 }} label={value.contract_type === 'fixed_term' ? `${t('employment.contract_end')} *` : t('employment.last_day')} value={value.end_date} onChangeText={(v) => set({ end_date: v })} testID="emp-end" />
        ) : null}
      </View>
      <Text variant="labelLarge" style={{ marginTop: 4 }}>
        {t('employment.work_time_label')}
      </Text>
      <SegmentedButtons
        value={value.work_time}
        onValueChange={(v) => set({ work_time: v as WorkTime })}
        buttons={WORK_TIMES.map((w) => ({ value: w, label: t(`employment.work_time.${w}`), testID: `emp-work-${w}` }))}
      />
      <Text variant="bodySmall" style={{ color: palette.muted }}>
        {t(`employment.work_time_hint.${value.work_time}`)}
      </Text>
      <TextInput
        mode="outlined"
        keyboardType="decimal-pad"
        label={value.work_time === 'flexible' ? t('employment.weekly_hours_optional') : t('employment.weekly_hours')}
        value={value.weekly_hours}
        onChangeText={(v) => set({ weekly_hours: v.replace(/[^\d.,]/g, '') })}
        right={<TextInput.Affix text="h" />}
        testID="emp-hours"
      />
      <Checkbox.Item
        mode="android"
        position="leading"
        label={t('employment.concrete_hours')}
        labelStyle={{ textAlign: 'left' }}
        style={{ paddingHorizontal: 0 }}
        status={value.work_hours ? 'checked' : 'unchecked'}
        onPress={() => set({ work_hours: value.work_hours ? undefined : [{ weekday: 1, start: '08:00', end: '12:00' }] })}
        testID="emp-concrete"
      />
      {value.work_hours ? (
        <>
          <WindowsEditor value={value.work_hours} onChange={(work_hours) => set({ work_hours })} />
          <AddWindowButton value={value.work_hours} onChange={(work_hours) => set({ work_hours })} />
        </>
      ) : null}
      <Text variant="bodySmall" style={{ color: palette.muted }}>
        {t('employment.concrete_hours_hint')}
      </Text>
      <Text variant="labelLarge" style={{ marginTop: 4 }}>
        {t('employment.pay_label')}
      </Text>
      {canBePaidHourly(role) ? (
        <SegmentedButtons
          value={value.pay_type}
          onValueChange={(v) => set({ pay_type: v as PayType })}
          buttons={[
            { value: 'monthly', label: t('employment.pay.monthly'), testID: 'emp-pay-monthly' },
            { value: 'hourly', label: t('employment.pay.hourly'), testID: 'emp-pay-hourly' },
          ]}
        />
      ) : null}
      {hourly ? (
        <TextInput
          mode="outlined"
          keyboardType="number-pad"
          label={t('employment.hourly_rate')}
          value={value.rate}
          onChangeText={(v) => set({ rate: digits(v) })}
          right={<TextInput.Affix text="FCFA / h" />}
          testID="emp-rate"
        />
      ) : (
        <TextInput
          mode="outlined"
          keyboardType="number-pad"
          label={t('employment.monthly_salary')}
          value={value.salary}
          onChangeText={(v) => set({ salary: digits(v) })}
          right={<TextInput.Affix text="FCFA" />}
          testID="emp-salary"
        />
      )}
      <Text variant="bodySmall" style={{ color: palette.muted }}>
        {hourly ? t('employment.hourly_hint') : t('employment.monthly_hint')}
      </Text>
      {showEnd ? (
        <TextInput mode="outlined" multiline label={t('employment.notes')} value={value.notes} onChangeText={(v) => set({ notes: v })} testID="emp-notes" />
      ) : null}
      {error ? <HelperText type="error" testID="emp-error">{error}</HelperText> : null}
    </View>
  );
}
