import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, HelperText, IconButton, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { GOALS, type Goal, type LearnerCertificate, type LearnerInput, type SignupOptions } from '@/api/learner';
import { Panel } from '@/components/ui';
import { uiLanguage } from '@/i18n';

export interface LearnerFormProps {
  options: SignupOptions;
  initial?: Partial<LearnerInput>;
  /** name, phone (and e-mail when `askEmail`) are asked here */
  askContact?: boolean;
  askEmail?: boolean;
  submitLabel: string;
  busy?: boolean;
  error?: string | null;
  /** extra fields above the learning part (account: e-mail + password) */
  header?: React.ReactNode;
  onSubmit: (input: LearnerInput) => void;
}

const THIS_YEAR = new Date().getFullYear();

/** Checks the typed data; returns an i18n key or null. */
export function learnerFormError(i: Partial<LearnerInput>, askContact: boolean): string | null {
  if (askContact && !i.full_name?.trim()) return 'solo.err_name';
  if (askContact && !i.phone?.trim() && !i.email?.trim()) return 'solo.err_contact';
  if (!i.language) return 'solo.err_language';
  if (!i.level_key) return 'solo.err_level';
  if (!i.goal) return 'solo.err_goal';
  for (const c of i.certificates ?? []) {
    if (!c.language || !c.level_key) return 'solo.err_cert';
    if (c.year != null && (c.year < 1980 || c.year > THIS_YEAR)) return 'solo.err_cert_year';
  }
  return null;
}

/** Registration / learner profile: contact, language, level, goal, certificates already held. */
export function LearnerProfileForm({ options, initial, askContact = true, askEmail = false, submitLabel, busy, error, header, onSubmit }: LearnerFormProps) {
  const { t } = useTranslation();
  const ui = uiLanguage();
  const [name, setName] = useState(initial?.full_name ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [language, setLanguage] = useState<string | null>(initial?.language ?? (options.languages.length === 1 ? options.languages[0].code : null));
  const [level, setLevel] = useState<string | null>(initial?.level_key ?? null);
  const [goal, setGoal] = useState<Goal | null>(initial?.goal ?? null);
  const [goalNote, setGoalNote] = useState(initial?.goal_note ?? '');
  const [hasCerts, setHasCerts] = useState<'yes' | 'no'>((initial?.certificates?.length ?? 0) > 0 ? 'yes' : 'no');
  const [certs, setCerts] = useState<LearnerCertificate[]>(initial?.certificates ?? []);
  const [check, setCheck] = useState<string | null>(null);

  const lang = options.languages.find((l) => l.code === language) ?? null;
  const langName = (code: string) => options.languages.find((l) => l.code === code)?.names?.[ui] ?? t(`languages.${code}`);
  const setCert = (i: number, patch: Partial<LearnerCertificate>) => setCerts((cs) => cs.map((c, k) => (k === i ? { ...c, ...patch } : c)));

  const submit = () => {
    const input: LearnerInput = {
      full_name: name,
      phone: askContact ? phone : null,
      email: askContact && askEmail ? email : null,
      language: language ?? '',
      level_key: level ?? '',
      goal: (goal ?? '') as Goal,
      goal_note: goalNote,
      certificates: hasCerts === 'yes' ? certs : [],
      ui_language: ui,
    };
    const err = learnerFormError(input, askContact);
    setCheck(err);
    if (!err) onSubmit(input);
  };

  return (
    <View style={styles.form} testID="learner-form">
      {header}
      {askContact ? (
        <Panel icon="account-outline" title={t('solo.about_you')}>
          <View style={styles.fields}>
            <TextInput testID="learner-name" mode="outlined" label={t('solo.full_name')} value={name} onChangeText={setName} autoComplete="name" />
            <TextInput testID="learner-phone" mode="outlined" label={t('solo.phone')} placeholder={t('auth.phone_hint')} value={phone ?? ''} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" />
            {askEmail ? (
              <TextInput testID="learner-email" mode="outlined" label={t('auth.email_label')} value={email ?? ''} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            ) : null}
          </View>
        </Panel>
      ) : null}

      <Panel icon="translate" title={t('solo.language_q')}>
        <View style={styles.chips}>
          {options.languages.map((l) => (
            <Chip key={l.code} testID={`learner-lang-${l.code}`} selected={l.code === language} showSelectedCheck
              onPress={() => { setLanguage(l.code); if (l.code !== language) setLevel(null); }}>
              {langName(l.code)}
            </Chip>
          ))}
        </View>
      </Panel>

      {lang ? (
        <Panel icon="stairs" title={t('solo.level_q')}>
          <Text variant="bodySmall" style={styles.muted}>{t('solo.level_hint')}</Text>
          <View style={styles.chips}>
            {lang.levels.map((l) => (
              <Chip key={l.key} testID={`learner-level-${l.key}`} selected={l.key === level} showSelectedCheck disabled={!l.has_content} onPress={() => setLevel(l.key)}>
                {l.label}
              </Chip>
            ))}
          </View>
        </Panel>
      ) : null}

      <Panel icon="flag-checkered" title={t('solo.goal_q')}>
        <View style={styles.chips}>
          {GOALS.map((g) => (
            <Chip key={g} testID={`learner-goal-${g}`} selected={g === goal} showSelectedCheck onPress={() => setGoal(g)}>
              {t(`solo.goal.${g}`)}
            </Chip>
          ))}
        </View>
        <TextInput testID="learner-goal-note" mode="outlined" dense label={t('solo.goal_note')} value={goalNote ?? ''} onChangeText={setGoalNote} maxLength={300} />
      </Panel>

      <Panel icon="certificate-outline" title={t('solo.certs_q')}>
        <SegmentedButtons
          value={hasCerts}
          onValueChange={(v) => {
            setHasCerts(v as 'yes' | 'no');
            if (v === 'yes' && certs.length === 0) setCerts([{ language: language ?? options.languages[0]?.code ?? 'de', level_key: '', provider: null, year: null }]);
          }}
          buttons={[
            { value: 'no', label: t('common.no'), testID: 'learner-certs-no' },
            { value: 'yes', label: t('common.yes'), testID: 'learner-certs-yes' },
          ]}
        />
        {hasCerts === 'yes'
          ? certs.map((c, i) => {
              const cl = options.languages.find((l) => l.code === c.language);
              return (
                <View key={i} style={styles.cert} testID={`learner-cert-${i}`}>
                  <View style={styles.certHead}>
                    <Text variant="labelLarge" style={styles.grow}>{t('solo.cert_n', { n: i + 1 })}</Text>
                    <IconButton icon="close" size={18} testID={`learner-cert-remove-${i}`} onPress={() => setCerts((cs) => cs.filter((_, k) => k !== i))} />
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                    {options.languages.map((l) => (
                      <Chip key={l.code} compact selected={l.code === c.language} onPress={() => setCert(i, { language: l.code, level_key: '', provider: null })}>
                        {langName(l.code)}
                      </Chip>
                    ))}
                  </ScrollView>
                  <View style={styles.chips}>
                    {(cl?.levels ?? []).map((l) => (
                      <Chip key={l.key} compact testID={`learner-cert-${i}-level-${l.key}`} selected={l.key === c.level_key} onPress={() => setCert(i, { level_key: l.key })}>
                        {l.label}
                      </Chip>
                    ))}
                  </View>
                  <View style={styles.chips}>
                    {(cl?.providers ?? []).map((p) => (
                      <Chip key={p.code} compact testID={`learner-cert-${i}-provider-${p.code}`} selected={p.code === c.provider}
                        onPress={() => setCert(i, { provider: p.code === c.provider ? null : p.code })}>
                        {p.name}
                      </Chip>
                    ))}
                  </View>
                  <TextInput testID={`learner-cert-${i}-year`} mode="outlined" dense label={t('solo.cert_year')} keyboardType="number-pad" maxLength={4}
                    value={c.year ? String(c.year) : ''} onChangeText={(v) => setCert(i, { year: v.replace(/\D/g, '') ? Number(v.replace(/\D/g, '')) : null })} />
                </View>
              );
            })
          : null}
        {hasCerts === 'yes' && certs.length < 10 ? (
          <Button icon="plus" mode="text" compact testID="learner-cert-add"
            onPress={() => setCerts((cs) => [...cs, { language: language ?? options.languages[0]?.code ?? 'de', level_key: '', provider: null, year: null }])}>
            {t('solo.cert_add')}
          </Button>
        ) : null}
      </Panel>

      {check ? <HelperText type="error" testID="learner-check">{t(check)}</HelperText> : null}
      {error ? <HelperText type="error" testID="learner-error">{error}</HelperText> : null}
      <Button mode="contained" icon="check" testID="learner-submit" onPress={submit} loading={busy} disabled={busy}>
        {submitLabel}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  fields: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 4 },
  row: { gap: 6 },
  muted: { opacity: 0.7 },
  cert: { gap: 6, paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E2E5EE' },
  certHead: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
});
