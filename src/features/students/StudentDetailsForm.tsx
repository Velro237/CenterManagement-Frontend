import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, HelperText, IconButton, Switch, Text, TextInput } from 'react-native-paper';

import {
  CERT_LEVELS,
  CERT_PROVIDERS,
  CONTACT_RELATIONS,
  contactPhoneValid,
  GOALS,
  ID_TYPES,
  OCCUPATIONS,
  type PriorCertificate,
  SOURCES,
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

/** Everything is optional: wrong values are named, nothing blocks the registration except an invalid phone or date. */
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
  const phoneOk = contactPhoneValid(value.contact_phone);
  const targetOk = !value.target_date || (isIsoDate(value.target_date) && value.target_date >= today);
  return (
    <>
      <Panel title={t('sdetails.situation')} icon="map-marker-outline" testID="details-situation">
        <View style={styles.row2}>
          <TextInput style={styles.flex} mode="outlined" testID="details-address" label={t('sdetails.address')} value={value.address} onChangeText={set('address')} />
          <TextInput style={styles.flex} mode="outlined" testID="details-city" label={t('sdetails.city')} value={value.city} onChangeText={set('city')} />
        </View>
        <Text variant="labelLarge">{t('sdetails.occupation')}</Text>
        <Chips value={value.occupation} options={OCCUPATIONS} prefix="sdetails.occ" onChange={set('occupation')} testID="details-occ" />
        <TextInput mode="outlined" testID="details-school" label={t('sdetails.school_or_employer')} value={value.school_or_employer} onChangeText={set('school_or_employer')} />
        <Text variant="labelLarge">{t('sdetails.id_document')}</Text>
        <Chips value={value.id_type} options={ID_TYPES} prefix="sdetails.idt" onChange={set('id_type')} testID="details-idt" />
        {value.id_type ? <TextInput mode="outlined" testID="details-id-number" label={t('sdetails.id_number')} value={value.id_number} onChangeText={set('id_number')} autoCapitalize="characters" /> : null}
      </Panel>

      <Panel title={t('sdetails.contact')} icon="account-child-outline" testID="details-contact">
        <Text variant="bodySmall" style={styles.muted}>
          {t('sdetails.contact_hint')}
        </Text>
        <View style={styles.row2}>
          <TextInput style={styles.flex} mode="outlined" testID="details-contact-name" label={t('sdetails.contact_name')} value={value.contact_name} onChangeText={set('contact_name')} />
          <TextInput
            style={styles.flex}
            mode="outlined"
            testID="details-contact-phone"
            label={t('common.phone')}
            keyboardType="phone-pad"
            left={<TextInput.Affix text="+237" />}
            value={value.contact_phone}
            onChangeText={set('contact_phone')}
            error={!phoneOk}
          />
        </View>
        {!phoneOk ? <HelperText type="error">{t('errors.phone')}</HelperText> : null}
        <Chips value={value.contact_relation} options={CONTACT_RELATIONS} prefix="sdetails.rel" onChange={set('contact_relation')} testID="details-rel" />
        {guardianLink && value.contact_name.trim() && value.contact_phone.trim() ? (
          <View style={styles.switchRow}>
            <Text style={styles.flex}>{t('sdetails.link_guardian')}</Text>
            <Switch testID="details-link-guardian" value={guardianLink.value} onValueChange={guardianLink.onChange} />
          </View>
        ) : null}
      </Panel>

      <Panel title={t('sdetails.goal_title')} icon="flag-checkered" testID="details-goal">
        <Chips value={value.goal} options={GOALS} prefix="sdetails.goal" onChange={set('goal')} testID="details-goal" />
        <View style={styles.row2}>
          <TextInput style={styles.flex} mode="outlined" testID="details-target-level" label={t('sdetails.target_level')} value={value.target_level} onChangeText={set('target_level')} autoCapitalize="characters" />
          <View style={styles.flex}>
            <DateInput mode="outlined" testID="details-target-date" label={t('sdetails.target_date')} value={value.target_date} onChangeText={set('target_date')} error={!targetOk} />
          </View>
        </View>
        {!targetOk ? <HelperText type="error">{t('sdetails.target_date_past')}</HelperText> : null}
        <TextInput mode="outlined" testID="details-goal-note" label={t('sdetails.goal_note')} value={value.goal_note} onChangeText={set('goal_note')} />
        <Text variant="labelLarge">{t('sdetails.source')}</Text>
        <Chips value={value.source} options={SOURCES} prefix="sdetails.src" onChange={set('source')} testID="details-src" />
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
