import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { listAdminCentres, type PersonInput, revokeSessions } from '@/api/admin';
import {
  adminAddOrgHead,
  adminCreateBranch,
  type AdminOrganisation,
  adminOrganisations,
  adminRemoveOrgHead,
  adminSaveOrganisation,
  adminSetCentreOrganisation,
  adminSetHeadquarters,
  type NewBranch,
  newBranchValid,
  personValid,
} from '@/api/orgs';
import { useAuth } from '@/auth/AuthProvider';
import { FilterBar } from '@/components/filters';
import { AsyncView, EmptyState, Panel, Row, Screen, StatusChip } from '@/components/ui';
import { LoginAccessButton } from '@/features/access/LoginAccess';
import { Picker } from '@/features/common/Picker';
import { ConfirmButton, contactLine, EditPersonButton, EMPTY_PERSON, PersonFields, useKnownPeople } from '@/features/platform/people';
import { useAction } from '@/features/platform/useAction';
import { matchesSearch } from '@/lib/filters';
import { useAsync } from '@/lib/useAsync';
import { platformMay } from '@/navigation/platformAreas';
import { palette } from '@/theme';

type Form = 'branch' | 'link' | 'head' | 'rename' | null;
const EMPTY_BRANCH: NewBranch = { name: '', city: '', contact: { phone: '', address: '' }, manager: EMPTY_PERSON };

function OrgCard({ o, centres, onSaved }: { o: AdminOrganisation; centres: { id: string; name: string; city: string; org: string | null }[]; onSaved: () => Promise<void> }) {
  const { t } = useTranslation();
  const { active, profile } = useAuth();
  const mayCentres = platformMay(active, 'centres');
  const mayPeople = platformMay(active, 'people');
  const a = useAction();
  const known = useKnownPeople();
  const [form, setForm] = useState<Form>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [name, setName] = useState(o.name);
  const [head, setHead] = useState<PersonInput>(EMPTY_PERSON);
  const [branch, setBranch] = useState<NewBranch>(EMPTY_BRANCH);
  const show = (f: Form) => { a.setError(null); setForm((x) => (x === f ? null : f)); };
  /** runs a change (false = called off by the person); the form closes only when the server took it */
  const act = async (fn: () => Promise<unknown>) => {
    const ok = await a.run(async () => (await fn()) !== false);
    if (!ok) return;
    setForm(null);
    setPick(null);
    setHead(EMPTY_PERSON);
    setBranch(EMPTY_BRANCH);
    await onSaved();
  };
  const free = centres.filter((c) => !o.centres.some((x) => x.id === c.id));
  const cities = [...new Set(o.centres.map((c) => c.city))].join(', ');
  return (
    <Panel
      title={o.name}
      icon="sitemap-outline"
      testID={`org-${o.id}`}
      right={mayCentres ? <Button compact icon="pencil" onPress={() => show('rename')} testID={`org-rename-${o.id}`}>{t('org.rename')}</Button> : undefined}
    >
      <Text variant="bodySmall" style={styles.muted}>{[t('org.branches', { count: o.centres.length }), cities, `${t('platform.students')}: ${o.centres.reduce((n, c) => n + (c.students ?? 0), 0)}`].filter(Boolean).join(' · ')}</Text>
      {form === 'rename' ? (
        <Row style={styles.form}>
          <TextInput style={styles.flex} mode="outlined" dense label={t('common.name')} value={name} onChangeText={setName} testID={`org-rename-name-${o.id}`} />
          <Button mode="contained" disabled={a.busy || name.trim().length < 2} onPress={() => void act(() => adminSaveOrganisation({ id: o.id, name: name.trim() }))} testID={`org-rename-save-${o.id}`}>{t('common.save')}</Button>
        </Row>
      ) : null}

      <Text variant="labelLarge" style={styles.muted}>{t('org.heads')}</Text>
      {o.heads.length === 0 ? <HelperText type="error">{t('org.no_head')}</HelperText> : null}
      {o.heads.map((h) => (
        <View key={h.id} style={styles.line} testID={`org-head-${h.id}`}>
          <View style={styles.flex}>
            <Text style={styles.name}>{h.name}</Text>
            <Text variant="bodySmall" style={styles.muted}>{contactLine(t, h)}</Text>
          </View>
          {mayPeople ? (
            <Row>
              <EditPersonButton person={h} onSaved={() => void onSaved()} testID={`org-head-edit-${h.id}`} />
              {h.profile_id !== profile?.id ? <LoginAccessButton profileId={h.profile_id} centreId={null} name={h.name} phone={h.phone} hasLogin={h.has_account} onDone={() => void onSaved()} testID={`org-head-access-${h.id}`} /> : null}
              {h.has_account && h.profile_id !== profile?.id ? <ConfirmButton icon="logout-variant" label={t('people.end_sessions')} text={t('people.end_sessions_text', { name: h.name })} onConfirm={() => revokeSessions(h.profile_id)} testID={`org-head-sessions-${h.id}`} /> : null}
              <ConfirmButton danger icon="account-remove" label={t('people.remove')} text={t('org.remove_head_text', { name: h.name, org: o.name })} onConfirm={async () => { await adminRemoveOrgHead(h.id); await onSaved(); }} testID={`org-head-remove-${h.id}`} />
            </Row>
          ) : null}
        </View>
      ))}

      <Text variant="labelLarge" style={styles.muted}>{t('org.branches_title')}</Text>
      {o.centres.map((c) => (
        <View key={c.id} style={styles.line} testID={`org-centre-${c.id}`}>
          <Pressable style={styles.flex} onPress={() => router.push(`/platform/centre/${c.id}`)} accessibilityRole="link">
            <Text style={[styles.name, styles.link]}>{c.name}</Text>
            <Text variant="bodySmall" style={styles.muted}>{[c.city, c.managers?.join(', ') || t('org.no_manager'), `${t('platform.students')}: ${c.students ?? 0}`].join(' · ')}</Text>
          </Pressable>
          {c.id === o.headquarters_id ? <StatusChip label={t('org.headquarters')} color={palette.brandAccent} /> : null}
          {c.status === 'suspended' ? <StatusChip label={t('platform.status.suspended')} color="#C62828" /> : null}
          {c.network === false ? <StatusChip label={t('org.feature_off')} color="#B45309" /> : null}
          {mayCentres ? (
            <Row>
              {c.id !== o.headquarters_id ? <Button compact icon="office-building-marker" disabled={a.busy} onPress={() => void act(() => adminSetHeadquarters(o.id, c.id))} testID={`org-hq-${c.id}`}>{t('org.set_headquarters')}</Button> : null}
              <ConfirmButton danger icon="link-off" label={t('org.unlink')} text={t('org.unlink_text', { name: c.name, org: o.name })} onConfirm={async () => { await adminSetCentreOrganisation(c.id, null); await onSaved(); }} testID={`org-centre-remove-${c.id}`} />
            </Row>
          ) : null}
        </View>
      ))}

      <Row>
        {mayCentres ? <Button mode={form === 'branch' ? 'contained' : 'contained-tonal'} icon="office-building-plus" disabled={o.centres.length === 0} onPress={() => show('branch')} testID={`org-new-branch-${o.id}`}>{t('org.new_branch.title')}</Button> : null}
        {mayCentres ? <Button mode="outlined" icon="link-plus" onPress={() => show('link')} testID={`org-link-${o.id}`}>{t('org.link_centre')}</Button> : null}
        {mayPeople ? <Button mode="outlined" icon="account-star" onPress={() => show('head')} testID={`org-add-head-${o.id}`}>{t('org.add_head')}</Button> : null}
      </Row>
      {o.centres.length === 0 ? <Text variant="bodySmall" style={styles.muted}>{t('org.link_first')}</Text> : null}

      {form === 'branch' ? (
        <View style={styles.form}>
          <Row>
            <TextInput style={styles.field} mode="outlined" dense label={`${t('org.new_branch.name')} *`} value={branch.name} onChangeText={(v) => setBranch((x) => ({ ...x, name: v }))} testID={`org-branch-name-${o.id}`} />
            <TextInput style={styles.field} mode="outlined" dense label={`${t('platform.city')} *`} value={branch.city} onChangeText={(v) => setBranch((x) => ({ ...x, city: v }))} testID={`org-branch-city-${o.id}`} />
          </Row>
          <Row>
            <TextInput style={styles.field} mode="outlined" dense label={t('common.phone')} keyboardType="phone-pad" value={branch.contact?.phone} onChangeText={(v) => setBranch((x) => ({ ...x, contact: { ...x.contact, phone: v } }))} />
            <TextInput style={styles.field} mode="outlined" dense label={t('platform.address')} value={branch.contact?.address} onChangeText={(v) => setBranch((x) => ({ ...x, contact: { ...x.contact, address: v } }))} />
          </Row>
          <Text variant="labelLarge">{t('people.kind.manager')}</Text>
          <PersonFields value={branch.manager!} onChange={(manager) => setBranch((x) => ({ ...x, manager }))} testID={`org-branch-manager-${o.id}`} />
          <Text variant="bodySmall" style={styles.muted}>{t('org.branch_copy_hint')}</Text>
          <Button
            mode="contained"
            loading={a.busy}
            disabled={a.busy || !newBranchValid(branch)}
            testID={`org-branch-save-${o.id}`}
            onPress={() => void act(async () => {
              const ids = await known.ask([branch.manager]);
              return ids ? adminCreateBranch(o.id, branch, ids[0]) : false;
            })}
          >
            {t('org.new_branch.create')}
          </Button>
        </View>
      ) : null}
      {form === 'link' ? (
        <Row style={styles.form}>
          <Picker testID={`org-add-centre-${o.id}`} label={t('platform.centre')} value={pick} onChange={setPick} options={free.map((c) => ({ value: c.id, label: `${c.name} · ${c.city}${c.org ? ` (${c.org})` : ''}` }))} />
          <Button mode="contained" disabled={!pick || a.busy} testID={`org-add-centre-save-${o.id}`} onPress={() => pick && void act(() => adminSetCentreOrganisation(pick, o.id))}>{t('org.link_centre')}</Button>
        </Row>
      ) : null}
      {form === 'head' ? (
        <View style={styles.form}>
          <PersonFields value={head} onChange={setHead} testID={`head-${o.id}`} />
          <Text variant="bodySmall" style={styles.muted}>{t('org.head_hint')}</Text>
          <Button
            mode="contained"
            loading={a.busy}
            disabled={a.busy || !personValid(head)}
            testID={`head-add-${o.id}`}
            onPress={() => void act(async () => {
              const ids = await known.ask([head]);
              return ids ? adminAddOrgHead(o.id, head, ids[0]) : false;
            })}
          >
            {t('org.add_head')}
          </Button>
        </View>
      ) : null}
      {a.error ? <HelperText type="error" testID={`org-error-${o.id}`}>{a.error}</HelperText> : null}
      {known.dialog}
    </Panel>
  );
}

/** Networks: heads, headquarters and branches in one place. */
export default function OrganisationsScreen() {
  const { t } = useTranslation();
  const { active } = useAuth();
  const orgs = useAsync(() => adminOrganisations(), []);
  const centres = useAsync(() => listAdminCentres(), []);
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const a = useAction();
  const reload = async () => { await Promise.all([orgs.reload(), centres.reload()]); };
  const centreRows = (centres.data ?? []).filter((c) => !c.is_platform).map((c) => ({ id: c.id, name: c.name, city: c.city, org: c.organisation_name ?? null }));
  return (
    <Screen testID="platform-orgs" refreshing={orgs.loading} onRefresh={() => void reload()}>
      <Stack.Screen options={{ headerShown: true, title: t('org.platform_title') }} />
      <Row style={styles.top}>
        <View style={styles.flex}><FilterBar testID="orgs-filter" placeholder={t('org.search')} search={q} onSearch={setQ} active={0} onReset={() => setQ('')} /></View>
        {platformMay(active, 'centres') ? <Button mode="contained" icon="domain-plus" onPress={() => setAdding((x) => !x)} testID="org-new">{t('org.new')}</Button> : null}
      </Row>
      {adding ? (
        <Panel title={t('org.new')} icon="domain-plus">
          <Text variant="bodySmall" style={styles.muted}>{t('org.new_hint')}</Text>
          <TextInput mode="outlined" label={t('common.name')} value={name} onChangeText={setName} testID="org-name" />
          {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
          <Button
            mode="contained"
            disabled={a.busy || name.trim().length < 2}
            testID="org-create"
            onPress={async () => {
              if (!(await a.run(() => adminSaveOrganisation({ name: name.trim() })))) return;
              setName('');
              setAdding(false);
              await reload();
            }}
          >
            {t('org.create')}
          </Button>
        </Panel>
      ) : null}
      <AsyncView state={orgs}>
        {(rows) => {
          const list = rows.filter((o) => matchesSearch(q, o.name, ...o.heads.map((h) => h.name), ...o.centres.flatMap((c) => [c.name, c.city])));
          return list.length ? <>{list.map((o) => <OrgCard key={o.id} o={o} centres={centreRows} onSaved={reload} />)}</> : <EmptyState icon="sitemap-outline" title={t('org.none')} hint={t('org.new_hint')} />;
        }}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 200 },
  field: { flex: 1, minWidth: 180 },
  top: { alignItems: 'flex-start' },
  muted: { color: palette.muted },
  name: { fontWeight: '700' },
  link: { color: palette.brand },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
  form: { gap: 8, padding: 12, borderRadius: 12, backgroundColor: palette.canvas },
});
