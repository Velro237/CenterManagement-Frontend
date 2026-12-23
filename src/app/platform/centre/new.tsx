import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, IconButton, List, SegmentedButtons, Switch, Text, TextInput } from 'react-native-paper';

import { filled, listAdminCentres, type NewCentreBranch, onboardCentre, type PersonInput } from '@/api/admin';
import { adminOrganisations, newBranchValid, personValid } from '@/api/orgs';
import { adminPlans } from '@/api/plans';
import { sendLoginLink } from '@/api/teaching';
import { DateInput } from '@/components/DateInput';
import { Panel, Row, Screen } from '@/components/ui';
import { EMAIL_LOGIN } from '@/config';
import { Picker } from '@/features/common/Picker';
import { CentreFields, centreForm, centreFormValid, detailsOf } from '@/features/platform/CentreFields';
import { LanguageChips } from '@/features/platform/CentreLanguages';
import { EMPTY_PERSON, PersonFields, useKnownPeople } from '@/features/platform/people';
import { useAction } from '@/features/platform/useAction';
import { errorText } from '@/lib/errors';
import { formatXAF, isIsoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { palette } from '@/theme';

type Mode = 'none' | 'existing' | 'new';

/** Onboarding of a customer: centre, responsible person, network with branches and plan, saved in one step. */
export default function NewCentreScreen() {
  const { t } = useTranslation();
  const plans = useAsync(() => adminPlans(), []);
  const orgs = useAsync(() => adminOrganisations(), []);
  const [c, setC] = useState(() => centreForm());
  const [owner, setOwner] = useState<PersonInput>(EMPTY_PERSON);
  const [languages, setLanguages] = useState<string[]>(['de']);
  const [mode, setMode] = useState<Mode>('none');
  const [orgId, setOrgId] = useState<string | null>(null);
  const [orgName, setOrgName] = useState('');
  const [hq, setHq] = useState(false);
  const [branches, setBranches] = useState<NewCentreBranch[]>([]);
  const [branchRight, setBranchRight] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [until, setUntil] = useState('');
  const a = useAction();
  const known = useKnownPeople();
  const setBranch = (i: number, patch: Partial<NewCentreBranch>) => setBranches((x) => x.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const missing = [
    !centreFormValid(c) && t('centre.missing.data'),
    languages.length === 0 && t('errors.language_required'),
    !personValid(owner) && t('centre.missing.owner'),
    mode === 'existing' && !orgId && t('centre.missing.network'),
    mode !== 'none' && branches.some((b) => !newBranchValid(b)) && t('centre.missing.branch'),
    until.trim() !== '' && !isIsoDate(until.trim()) && t('errors.date'),
  ].filter(Boolean) as string[];

  const save = async () => {
    const rows = mode === 'none' ? [] : branches;
    const r = await a.run(async () => {
      const ids = await known.ask([owner, ...rows.map((b) => b.manager)]);
      if (!ids) return null;
      return onboardCentre({
        name: c.name,
        city: c.city,
        contact: c.contact,
        details: detailsOf(c),
        languages,
        owner: { ...owner, confirmed: ids[0] },
        organisation: mode === 'none' ? { mode } : mode === 'new' ? { mode, name: orgName.trim() || c.name.trim() } : { mode, id: orgId!, headquarters: hq },
        plan_id: plan ?? undefined,
        plan_until: until.trim() || undefined,
        branch_right: branchRight,
        branches: rows.map((b, i) => ({ ...b, manager: b.manager?.full_name.trim() ? { ...b.manager, confirmed: ids[i + 1] } : undefined })),
      });
    });
    if (!r) return;
    let info = t('centre.created');
    const email = filled(owner).email?.toLowerCase();
    // with login e-mails on, the first owner gets the invitation at once; else "Create login" waits on the next screen
    if (EMAIL_LOGIN && email) {
      try {
        const m = (await listAdminCentres()).find((x) => x.id === r.centre_id)?.owners.find((o) => o.email?.toLowerCase() === email);
        if (m) {
          const sent = await sendLoginLink(m.membership_id);
          info = t(sent.sent === 'invite' ? 'staff.link_sent' : 'staff.reset_sent', { email: sent.email });
        }
      } catch (e) {
        info = t('staff.link_failed', { error: errorText(t, e) });
      }
    }
    router.replace({ pathname: '/platform/centre/[id]', params: { id: r.centre_id, info, tab: 'people' } });
  };

  return (
    <Screen testID="new-centre-screen">
      <Stack.Screen options={{ headerShown: true, title: t('platform.new_centre') }} />
      <Panel title={`1. ${t('platform.master_data')}`} icon="domain">
        <CentreFields value={c} onChange={setC} prefix="centre" />
        <Text variant="labelLarge" style={styles.muted}>{t('platform.languages')}</Text>
        <LanguageChips value={languages} onChange={setLanguages} testID="new-centre-lang" />
      </Panel>
      <Panel title={`2. ${t('platform.first_owner')}`} icon="account-tie">
        <PersonFields value={owner} onChange={setOwner} testID="owner" />
        <Text variant="bodySmall" style={styles.muted}>{t('platform.owner_hint')}</Text>
      </Panel>
      <Panel title={`3. ${t('centre.network_title')}`} icon="sitemap-outline">
        <SegmentedButtons
          value={mode}
          onValueChange={(v) => setMode(v as Mode)}
          buttons={(['none', 'new', 'existing'] as const).map((v) => ({ value: v, label: t(`centre.network.${v}`), testID: `network-${v}` }))}
        />
        <Text variant="bodySmall" style={styles.muted}>{t(`centre.network_hint.${mode}`)}</Text>
        {mode === 'new' ? <TextInput mode="outlined" dense label={t('org.name')} placeholder={c.name} value={orgName} onChangeText={setOrgName} testID="network-name" /> : null}
        {mode === 'existing' ? (
          <>
            <Picker testID="network-pick" label={t('org.network')} value={orgId} onChange={setOrgId} options={(orgs.data ?? []).map((o) => ({ value: o.id, label: o.name, description: o.centres.map((x) => x.city).join(', ') }))} />
            <List.Item title={t('centre.is_hq')} right={() => <Switch value={hq} onValueChange={setHq} testID="network-hq" />} />
          </>
        ) : null}
        {mode !== 'none' ? (
          <>
            {branches.map((b, i) => (
              <View key={i} style={styles.branch} testID={`branch-form-${i}`}>
                <Row>
                  <Text variant="titleSmall" style={styles.flex}>{t('centre.branch_no', { no: i + 1 })}</Text>
                  <IconButton icon="close" size={18} onPress={() => setBranches((x) => x.filter((_, j) => j !== i))} accessibilityLabel={t('common.delete')} testID={`branch-remove-${i}`} />
                </Row>
                <Row>
                  <TextInput style={styles.field} mode="outlined" dense label={`${t('org.new_branch.name')} *`} value={b.name} onChangeText={(name) => setBranch(i, { name })} testID={`branch-name-${i}`} />
                  <TextInput style={styles.field} mode="outlined" dense label={`${t('platform.city')} *`} value={b.city} onChangeText={(city) => setBranch(i, { city })} testID={`branch-city-${i}`} />
                </Row>
                <Text variant="bodySmall" style={styles.muted}>{t('centre.branch_manager_hint')}</Text>
                <PersonFields value={b.manager ?? EMPTY_PERSON} onChange={(manager) => setBranch(i, { manager })} testID={`branch-manager-${i}`} />
              </View>
            ))}
            <Button icon="office-building-plus" mode="outlined" style={styles.start} onPress={() => setBranches((x) => [...x, { name: '', city: '' }])} testID="branch-add">{t('org.add_branch')}</Button>
          </>
        ) : null}
        <List.Item title={t('org.right.switch')} description={t('org.right.hint')} descriptionNumberOfLines={3} right={() => <Switch value={branchRight} onValueChange={setBranchRight} testID="onboard-branch-right" />} />
      </Panel>
      <Panel title={`4. ${t('plan.plan')}`} icon="tag-outline">
        <Row>
          <View style={styles.field}>
            <Picker testID="onboard-plan" label={t('plan.plan')} value={plan} onChange={setPlan} options={(plans.data ?? []).filter((p) => p.active).map((p) => ({ value: p.id, label: `${p.name} · ${formatXAF(p.price_month)}`, description: p.description ?? undefined }))} />
          </View>
          <View style={styles.field}>
            <DateInput mode="outlined" dense label={t('plan.until_label')} value={until} onChangeText={setUntil} testID="onboard-until" />
          </View>
        </Row>
        <Text variant="bodySmall" style={styles.muted}>{t('centre.plan_hint', { plan: plans.data?.find((p) => p.is_default)?.name ?? '–' })}</Text>
      </Panel>
      {missing.length ? <HelperText type="info" testID="onboard-missing">{`${t('centre.missing.title')} ${missing.join(' · ')}`}</HelperText> : null}
      {a.error ? <HelperText type="error" testID="onboard-error">{a.error}</HelperText> : null}
      <Button testID="centre-save" mode="contained" loading={a.busy} disabled={a.busy || missing.length > 0} onPress={() => void save()}>
        {t('centre.create')}
      </Button>
      {known.dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: palette.muted },
  flex: { flex: 1 },
  field: { flexGrow: 1, flexBasis: 220 },
  branch: { gap: 8, padding: 12, borderRadius: 12, backgroundColor: palette.canvas },
  start: { alignSelf: 'flex-start' },
});
