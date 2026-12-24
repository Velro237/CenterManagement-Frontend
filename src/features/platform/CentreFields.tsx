import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Chip, Text, TextInput } from 'react-native-paper';

import { CENTRE_KINDS, type CentreDetails } from '@/api/admin';
import { DateInput } from '@/components/DateInput';
import { palette } from '@/theme';

export interface CentreForm {
  name: string;
  city: string;
  contact: { phone?: string; email?: string; address?: string };
  /** every field as typed (numbers too) */
  details: Partial<Record<keyof CentreDetails, string>>;
}

export function centreForm(c?: { name: string; city: string; contact: CentreForm['contact']; details?: CentreDetails }): CentreForm {
  return {
    name: c?.name ?? '',
    city: c?.city ?? '',
    contact: { phone: c?.contact.phone ?? '', email: c?.contact.email ?? '', address: c?.contact.address ?? '' },
    details: Object.fromEntries(Object.entries(c?.details ?? {}).map(([k, v]) => [k, String(v)])),
  };
}

/** Typed form → what the server stores. */
export function detailsOf(f: CentreForm): CentreDetails {
  const { expected_students: n, ...rest } = f.details;
  return { ...(rest as CentreDetails), ...(n?.trim() ? { expected_students: Number(n) } : {}) };
}

export function centreFormValid(f: CentreForm): boolean {
  return f.name.trim().length >= 2 && f.city.trim() !== '' && /^\d*$/.test(f.details.expected_students?.trim() ?? '');
}

type DetailText = Exclude<keyof CentreDetails, 'kind' | 'opened_on'>;

/** Master data of a centre, grouped: identity, place, contact, registration. Only name and city are required. */
export function CentreFields({ value, onChange, prefix, own }: { value: CentreForm; onChange: (f: CentreForm) => void; prefix: string; /** the owner's own centre: without the planning figures and notes of the platform */ own?: boolean }) {
  const { t } = useTranslation();
  const detail = (k: DetailText, extra: object = {}) => (
    <TextInput key={k} style={styles.field} mode="outlined" dense label={t(`centre.${k}`)} value={value.details[k] ?? ''} onChangeText={(v) => onChange({ ...value, details: { ...value.details, [k]: v } })} testID={`${prefix}-${k}`} {...extra} />
  );
  const contact = (k: keyof CentreForm['contact'], label: string, extra: object = {}) => (
    <TextInput key={k} style={styles.field} mode="outlined" dense label={label} value={value.contact[k]} onChangeText={(v) => onChange({ ...value, contact: { ...value.contact, [k]: v } })} testID={`${prefix}-${k}`} {...extra} />
  );
  return (
    <View style={styles.form}>
      <View style={styles.row}>
        <TextInput style={styles.field} mode="outlined" dense label={`${t('common.name')} *`} value={value.name} onChangeText={(name) => onChange({ ...value, name })} testID={`${prefix}-name`} />
        {detail('legal_name')}
      </View>
      <View style={styles.chips}>
        {CENTRE_KINDS.map((k) => (
          <Chip key={k} compact selected={value.details.kind === k} mode={value.details.kind === k ? 'flat' : 'outlined'} onPress={() => onChange({ ...value, details: { ...value.details, kind: value.details.kind === k ? '' : k } })} testID={`${prefix}-kind-${k}`}>
            {t(`centre.kinds.${k}`)}
          </Chip>
        ))}
      </View>
      <Text variant="labelLarge" style={styles.group}>{t('centre.place')}</Text>
      <View style={styles.row}>
        <TextInput style={styles.field} mode="outlined" dense label={`${t('platform.city')} *`} value={value.city} onChangeText={(city) => onChange({ ...value, city })} testID={`${prefix}-city`} />
        {detail('district')}
        {detail('region')}
        {detail('country')}
      </View>
      <View style={styles.row}>{contact('address', t('platform.address'))}</View>
      <Text variant="labelLarge" style={styles.group}>{t('centre.contact')}</Text>
      <View style={styles.row}>
        {contact('phone', t('common.phone'), { keyboardType: 'phone-pad' })}
        {contact('email', t('common.email'), { keyboardType: 'email-address', autoCapitalize: 'none' })}
        {detail('website', { autoCapitalize: 'none' })}
      </View>
      <View style={styles.row}>
        {detail('contact_person')}
        {detail('contact_role')}
      </View>
      <Text variant="labelLarge" style={styles.group}>{t('centre.registration')}</Text>
      <View style={styles.row}>
        {detail('registration_no')}
        {detail('tax_no')}
        {detail('authorisation_no')}
      </View>
      <View style={styles.row}>
        <View style={styles.field}>
          <DateInput mode="outlined" dense label={t('centre.opened_on')} value={value.details.opened_on ?? ''} onChangeText={(v) => onChange({ ...value, details: { ...value.details, opened_on: v } })} testID={`${prefix}-opened_on`} />
        </View>
        {own ? null : detail('expected_students', { keyboardType: 'number-pad' })}
      </View>
      {own ? null : <View style={styles.row}>{detail('notes', { multiline: true })}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  field: { flexGrow: 1, flexBasis: 200 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  group: { color: palette.muted, marginTop: 6 },
});
