import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { type StaffDetail, type StaffProfilePatch, updateStaffProfile } from '@/api/staff';
import { DateInput } from '@/components/DateInput';
import { Panel } from '@/components/ui';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { palette, spacing } from '@/theme';

type Form = Required<{ [K in keyof StaffProfilePatch]: string }>;
const IDENTITY = ['full_name', 'phone', 'email', 'date_of_birth', 'place_of_birth', 'gender'] as const;
const JOB = ['address', 'city', 'nationality', 'id_number', 'emergency_name', 'emergency_phone'] as const;

function formOf(d: StaffDetail): Form {
  const x = d.details ?? ({} as Partial<NonNullable<StaffDetail['details']>>);
  return {
    full_name: d.full_name, phone: d.phone ?? '', email: d.email ?? '', date_of_birth: d.date_of_birth ?? '', place_of_birth: d.place_of_birth ?? '', gender: d.gender ?? '',
    address: x.address ?? '', city: x.city ?? '', nationality: x.nationality ?? '', id_number: x.id_number ?? '', emergency_name: x.emergency_name ?? '', emergency_phone: x.emergency_phone ?? '',
  };
}

/** Name, contact, birth and private data of a staff member; the owner corrects them here. */
export function PersonalDataPanel({ d, onSaved }: { d: StaffDetail; onSaved: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = formOf(d);
  const locked = !!d.identity_lock;
  const patch = f ? (Object.fromEntries((Object.keys(saved) as (keyof Form)[]).filter((k) => f[k].trim() !== saved[k]).map((k) => [k, f[k].trim()])) as StaffProfilePatch) : {};
  const input = (k: keyof Form, extra: object = {}) =>
    f ? (
      <TextInput
        key={k}
        style={styles.input}
        mode="outlined"
        dense
        label={t(`personal.${k}`) + (k === 'full_name' ? ' *' : '')}
        value={f[k]}
        onChangeText={(v) => setF({ ...f, [k]: v })}
        disabled={locked && (IDENTITY as readonly string[]).includes(k)}
        testID={`personal-${k}`}
        {...extra}
      />
    ) : null;
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await updateStaffProfile(d.membership_id, patch);
      setF(null);
      onSaved();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  const shown = (k: keyof Form) => (k === 'date_of_birth' && saved[k] ? formatDate(saved[k]) : k === 'gender' && saved[k] ? t(`personal.genders.${saved[k]}`, { defaultValue: saved[k] }) : saved[k] || '—');
  return (
    <Panel
      title={t('personal.title')}
      icon="card-account-details-outline"
      testID="staff-personal"
      right={f ? undefined : <Button compact icon="pencil" testID="personal-edit" onPress={() => { setError(null); setF(saved); }}>{t('common.edit')}</Button>}
    >
      {f ? (
        <View style={styles.form}>
          {locked ? <HelperText type="info" testID="personal-locked">{t(`personal.locked.${d.identity_lock}`)}</HelperText> : null}
          <View style={styles.row}>{input('full_name')}</View>
          <View style={styles.row}>
            {input('phone', { keyboardType: 'phone-pad' })}
            {input('email', { keyboardType: 'email-address', autoCapitalize: 'none' })}
          </View>
          {d.has_account && ('phone' in patch || 'email' in patch) ? <HelperText type="info" testID="personal-login-hint">{t('personal.login_hint')}</HelperText> : null}
          <View style={styles.row}>
            <DateInput style={styles.input} mode="outlined" dense label={t('personal.date_of_birth')} value={f.date_of_birth} onChangeText={(v) => setF({ ...f, date_of_birth: v })} disabled={locked} testID="personal-date_of_birth" />
            {input('place_of_birth')}
            {input('nationality')}
          </View>
          <SegmentedButtons
            value={f.gender}
            onValueChange={(v) => setF({ ...f, gender: v === f.gender ? '' : v })}
            buttons={(['f', 'm', 'other'] as const).map((g) => ({ value: g, label: t(`personal.genders.${g}`), disabled: locked, testID: `personal-gender-${g}` }))}
          />
          <View style={styles.row}>{(['address', 'city', 'id_number'] as const).map((k) => input(k))}</View>
          <View style={styles.row}>
            {input('emergency_name')}
            {input('emergency_phone', { keyboardType: 'phone-pad' })}
          </View>
          {error ? <HelperText type="error" testID="personal-error">{error}</HelperText> : null}
          <View style={styles.row}>
            <Button mode="contained" icon="content-save-outline" loading={busy} testID="personal-save"
              disabled={busy || f.full_name.trim().length < 2 || !(f.phone.trim() || f.email.trim()) || Object.keys(patch).length === 0} onPress={() => void save()}>
              {t('common.save')}
            </Button>
            <Button onPress={() => setF(null)} disabled={busy}>{t('common.cancel')}</Button>
          </View>
        </View>
      ) : (
        <View style={styles.row}>
          {[...IDENTITY, ...JOB].map((k) => (
            <View key={k} style={styles.field}>
              <Text variant="bodySmall" style={styles.muted}>{t(`personal.${k}`)}</Text>
              <Text variant="bodyLarge" testID={`personal-value-${k}`}>{shown(k)}</Text>
            </View>
          ))}
        </View>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  input: { flexGrow: 1, flexBasis: 200 },
  field: { minWidth: 180, flexGrow: 1, flexBasis: '30%', gap: 2 },
  muted: { color: palette.muted },
});
