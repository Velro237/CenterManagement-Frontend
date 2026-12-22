import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, HelperText, IconButton, Switch, Text, TextInput } from 'react-native-paper';

import {
  CERT_LEVELS,
  CERT_PROVIDERS,
  CONTACT_RELATIONS,
  contactPhoneValid,
  GOALS,
  OCCUPATIONS,
  type PriorCertificate,
  type StudentDetails,
} from '@/api/studentFile';
import { DateInput } from '@/components/DateInput';
import { Panel } from '@/components/ui';
import { isIsoDate } from '@/lib/format';
import { palette, spacing } from '@/theme';

function Chips({ value, options, prefix, onChange, testID }: { value: string; options: readonly string[]; prefix: string; onChange: (v: string) => void; testID: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.chips}>
      {options.map((o) => (
        <Chip
          key={o}
          compact
          mode={value === o ? 'flat' : 'outlined'}
          selected={value === o}
          showSelectedCheck={false}
          testID={`${testID}-${o}`}
          accessibilityState={{ selected: value === o }}
          style={value === o ? styles.chipOn : styles.chipOff}
          textStyle={value === o ? styles.chipOnText : undefined}
          onPress={() => onChange(value === o ? '' : o)}
        >
          {t(`${prefix}.${o}`)}
        </Chip>
      ))}
    </View>
  );
}

type Contact = { name: string; phone: string; relation: string };

function ContactFields({ contact, onChange, testID }: { contact: Contact; onChange: (value: Contact) => void; testID: string }) {
  const { t } = useTranslation();
  const phoneOk = contactPhoneValid(contact.phone);
  return (
    <>
      <View style={styles.row2}>
        <TextInput style={styles.flex} mode="outlined" testID={`${testID}-name`} label={t('sdetails.contact_name')}
          value={contact.name} onChangeText={(name) => onChange({ ...contact, name })} />
        <TextInput style={styles.flex} mode="outlined" testID={`${testID}-phone`} label={t('common.phone')} keyboardType="phone-pad"
          left={<TextInput.Affix text="+237" />} value={contact.phone} onChangeText={(phone) => onChange({ ...contact, phone })} error={!phoneOk} />
      </View>
      {!phoneOk ? <HelperText type="error">{t('errors.phone')}</HelperText> : null}
      <Chips value={contact.relation} options={CONTACT_RELATIONS} prefix="sdetails.rel"
        onChange={(relation) => onChange({ ...contact, relation })} testID={testID === 'details-contact' ? 'details-rel' : `${testID}-rel`} />
    </>
  );
}

/**
 * Optional registration details: address and situation, contact person / parent, goal, certificates already held, notes.
 * Used on "New student" and on the student file ("Edit details").
 */
export default function StudentDetailsForm({
  value,
  onChange,
  certs,
  onCertsChange,
  guardianLink,
}: {
  value: StudentDetails;
  onChange: (d: StudentDetails) => void;
  certs?: PriorCertificate[];
  onCertsChange?: (c: PriorCertificate[]) => void;
  /** parents module on: offer to link the contact as a parent in the app */
  guardianLink?: { value: boolean; onChange: (v: boolean) => void };
}) {
  const { t } = useTranslation();
  const set = (k: keyof StudentDetails) => (v: string) => onChange({ ...value, [k]: v });
  const today = new Date().toISOString().slice(0, 10);
  const [showSecondary, setShowSecondary] = useState(() => !!(value.secondary_contact_name || value.secondary_contact_phone || value.secondary_contact_relation));
  return (
    <>
      <Panel title={t('sdetails.situation')} icon="map-marker-outline" testID="details-situation">
        <View style={styles.row2}>
          <TextInput style={styles.flex} mode="outlined" testID="details-address" label={t('sdetails.address')} value={value.address} onChangeText={set('address')} />
          <TextInput style={styles.flex} mode="outlined" testID="details-city" label={t('sdetails.city')} value={value.city} onChangeText={set('city')} />
        </View>
        <Text variant="labelLarge">{t('sdetails.occupation')}</Text>
        <Chips
          value={value.occupation}
          options={OCCUPATIONS}
          prefix="sdetails.occ"
          onChange={(occupation) => onChange({
            ...value,
            occupation,
            school_or_employer: value.occupation === 'other' || occupation === 'other' ? '' : value.school_or_employer,
          })}
          testID="details-occ"
        />
        {value.occupation === 'other' && (
          <TextInput mode="outlined" testID="details-occ-other-text" label={t('sdetails.occupation_other')}
            value={value.school_or_employer} onChangeText={set('school_or_employer')} maxLength={200} />
        )}
      </Panel>

      <Panel title={t('sdetails.contact')} icon="account-child-outline" testID="details-contact">
        <Text variant="bodySmall" style={styles.muted}>
          {t('sdetails.contact_hint')}
        </Text>
        <ContactFields testID="details-contact"
          contact={{ name: value.contact_name, phone: value.contact_phone, relation: value.contact_relation }}
          onChange={({ name, phone, relation }) => onChange({ ...value, contact_name: name, contact_phone: phone, contact_relation: relation })} />
        {guardianLink && value.contact_name.trim() && value.contact_phone.trim() ? (
          <View style={styles.switchRow}>
            <Text style={styles.flex}>{t('sdetails.link_guardian')}</Text>
            <Switch testID="details-link-guardian" value={guardianLink.value} onValueChange={guardianLink.onChange} />
          </View>
        ) : null}
        {showSecondary ? (
          <>
            <View style={styles.switchRow}>
              <Text variant="labelLarge" style={styles.flex}>{t('sdetails.secondary_contact')}</Text>
              <IconButton icon="close" accessibilityLabel={t('common.delete')} onPress={() => {
                onChange({ ...value, secondary_contact_name: '', secondary_contact_phone: '', secondary_contact_relation: '' });
                setShowSecondary(false);
              }} />
            </View>
            <ContactFields testID="details-secondary-contact"
              contact={{ name: value.secondary_contact_name, phone: value.secondary_contact_phone, relation: value.secondary_contact_relation }}
              onChange={({ name, phone, relation }) => onChange({
                ...value, secondary_contact_name: name, secondary_contact_phone: phone, secondary_contact_relation: relation,
              })} />
          </>
        ) : (
          <Button compact icon="account-plus-outline" style={{ alignSelf: 'flex-start' }} testID="details-add-secondary-contact"
            onPress={() => setShowSecondary(true)}>{t('sdetails.add_secondary_contact')}</Button>
        )}
      </Panel>

      <Panel title={t('sdetails.goal_title')} icon="flag-checkered" testID="details-goal">
        <Chips value={value.goal} options={GOALS} prefix="sdetails.goal" onChange={set('goal')} testID="details-goal" />
      </Panel>

      {certs && onCertsChange ? (
        <Panel
          title={t('sdetails.prior_certs')}
          icon="certificate-outline"
          testID="details-certs"
          right={
            <Button compact icon="plus" testID="details-cert-add" onPress={() => onCertsChange([...certs, { provider: 'goethe', level: 'A1', date: '' }])}>
              {t('common.add')}
            </Button>
          }
        >
          {certs.length === 0 ? (
            <Text variant="bodySmall" style={styles.muted}>
              {t('sdetails.prior_certs_hint')}
            </Text>
          ) : null}
          {certs.map((c, i) => {
            const upd = (patch: Partial<PriorCertificate>) => onCertsChange(certs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            const dateOk = !c.date || (isIsoDate(c.date) && c.date <= today);
            return (
              <View key={i} style={styles.certRow} testID={`details-cert-${i}`}>
                <Chips value={c.provider} options={CERT_PROVIDERS} prefix="sdetails.prov" onChange={(v) => upd({ provider: v })} testID={`details-cert-${i}-prov`} />
                <Chips value={c.level} options={CERT_LEVELS} prefix="sdetails.lvl" onChange={(v) => upd({ level: v })} testID={`details-cert-${i}-lvl`} />
                <View style={styles.switchRow}>
                  <View style={styles.flex}>
                    <DateInput mode="outlined" testID={`details-cert-${i}-date`} label={t('sdetails.cert_date')} value={c.date} onChangeText={(v) => upd({ date: v })} error={!dateOk} />
                  </View>
                  <IconButton icon="delete-outline" accessibilityLabel={t('common.delete')} onPress={() => onCertsChange(certs.filter((_, j) => j !== i))} />
                </View>
              </View>
            );
          })}
        </Panel>
      ) : null}

      <Panel title={t('sdetails.notes')} icon="note-text-outline">
        <TextInput mode="outlined" testID="details-notes" multiline numberOfLines={3} label={t('sdetails.notes_label')} value={value.notes} onChangeText={set('notes')} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chipOn: { backgroundColor: palette.brand },
  chipOff: { backgroundColor: '#FFFFFF' },
  chipOnText: { color: '#FFFFFF' },
  row2: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flexGrow: 1, flexBasis: 220 },
  muted: { color: palette.muted },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  certRow: { gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
});
