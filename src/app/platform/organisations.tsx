import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Button, Card, HelperText, IconButton, List, TextInput } from 'react-native-paper';

import { listAdminCentres } from '@/api/admin';
import {
  adminAddOrgHead,
  type AdminOrganisation,
  adminOrganisations,
  adminRemoveOrgHead,
  adminSaveOrganisation,
  adminSetCentreOrganisation,
  type PersonInput,
  personValid,
} from '@/api/orgs';
import { AsyncView, Row, Screen, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';
import { useAsync } from '@/lib/useAsync';

function OrgCard({ o, centres, onSaved }: { o: AdminOrganisation; centres: { id: string; name: string; city: string; org: string | null }[]; onSaved: () => void }) {
  const { t } = useTranslation();
  const a = useAction();
  const [pick, setPick] = useState<string | null>(null);
  const [head, setHead] = useState<PersonInput>({ full_name: '', phone: '', email: '' });
  const free = centres.filter((c) => !o.centres.some((x) => x.id === c.id));
  return (
    <Card mode="outlined" testID={`org-${o.id}`}>
      <Card.Title title={o.name} subtitle={t('org.branches', { count: o.centres.length })} />
      <Card.Content style={styles.gap}>
        <List.Subheader>{t('org.branches_title')}</List.Subheader>
        {o.centres.map((c) => (
          <List.Item
            key={c.id}
            title={c.name}
            description={c.city}
            left={(p) => <List.Icon {...p} icon="office-building" />}
            testID={`org-centre-${c.id}`}
            right={() => <IconButton icon="link-off" onPress={() => void a.run(() => adminSetCentreOrganisation(c.id, null)).then(onSaved)} testID={`org-centre-remove-${c.id}`} />}
          />
        ))}
        <Row>
          <Picker
            testID={`org-add-centre-${o.id}`}
            label={t('org.add_branch')}
            value={pick}
            onChange={setPick}
            options={free.map((c) => ({ value: c.id, label: `${c.name} · ${c.city}${c.org ? ` (${c.org})` : ''}` }))}
          />
          <Button
            mode="contained-tonal"
            icon="link-plus"
            disabled={!pick || a.busy}
            testID={`org-add-centre-save-${o.id}`}
            onPress={() => pick && void a.run(() => adminSetCentreOrganisation(pick, o.id)).then(() => { setPick(null); onSaved(); })}
          >
            {t('org.add_branch')}
          </Button>
        </Row>
        <List.Subheader>{t('org.heads')}</List.Subheader>
        {o.heads.map((h) => (
          <List.Item
            key={h.id}
            title={h.name}
            description={[h.phone, h.email, h.has_account ? null : t('staff.no_account')].filter(Boolean).join(' · ')}
            left={(p) => <List.Icon {...p} icon="account-star" />}
            testID={`org-head-${h.id}`}
            right={() => <IconButton icon="account-remove" onPress={() => void a.run(() => adminRemoveOrgHead(h.id)).then(onSaved)} testID={`org-head-remove-${h.id}`} />}
          />
        ))}
        <TextInput mode="outlined" dense label={t('common.name')} value={head.full_name} onChangeText={(v) => setHead((x) => ({ ...x, full_name: v }))} testID={`head-name-${o.id}`} />
        <Row>
          <TextInput style={styles.flex} mode="outlined" dense label={t('common.phone')} value={head.phone} onChangeText={(v) => setHead((x) => ({ ...x, phone: v }))} keyboardType="phone-pad" testID={`head-phone-${o.id}`} />
          <TextInput style={styles.flex} mode="outlined" dense label={t('common.email')} value={head.email} onChangeText={(v) => setHead((x) => ({ ...x, email: v }))} autoCapitalize="none" testID={`head-email-${o.id}`} />
        </Row>
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      </Card.Content>
      <Card.Actions>
        <Button
          mode="contained-tonal"
          icon="account-star"
          disabled={a.busy || !personValid(head)}
          testID={`head-add-${o.id}`}
          onPress={() => void a.run(() => adminAddOrgHead(o.id, head)).then((id) => { if (!id) return; setHead({ full_name: '', phone: '', email: '' }); onSaved(); })}
        >
          {t('org.add_head')}
        </Button>
      </Card.Actions>
    </Card>
  );
}

export default function OrganisationsScreen() {
  const { t } = useTranslation();
  const orgs = useAsync(() => adminOrganisations(), []);
  const centres = useAsync(() => listAdminCentres(), []);
  const [name, setName] = useState('');
  const a = useAction();
  const reload = () => {
    orgs.reload();
    centres.reload();
  };
  const orgOf = new Map<string, string>();
  for (const o of orgs.data ?? []) for (const c of o.centres) orgOf.set(c.id, o.name);
  const centreRows = (centres.data ?? []).map((c) => ({ id: c.id, name: c.name, city: c.city, org: orgOf.get(c.id) ?? null }));
  return (
    <Screen testID="platform-orgs" refreshing={orgs.loading} onRefresh={reload}>
      <Stack.Screen options={{ headerShown: true, title: t('org.platform_title') }} />
      <Card mode="outlined">
        <Card.Title title={t('org.new')} subtitle={t('org.new_hint')} subtitleNumberOfLines={3} />
        <Card.Content style={styles.gap}>
          <TextInput mode="outlined" label={t('common.name')} value={name} onChangeText={setName} testID="org-name" />
          {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        </Card.Content>
        <Card.Actions>
          <Button
            mode="contained"
            icon="domain-plus"
            disabled={a.busy || name.trim().length < 2}
            testID="org-create"
            onPress={() => void a.run(() => adminSaveOrganisation({ name: name.trim() })).then((id) => { if (!id) return; setName(''); reload(); })}
          >
            {t('org.create')}
          </Button>
        </Card.Actions>
      </Card>
      <SectionTitle>{t('org.all')}</SectionTitle>
      <AsyncView state={orgs}>{(rows) => <>{rows.map((o) => <OrgCard key={o.id} o={o} centres={centreRows} onSaved={reload} />)}</>}</AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 }, gap: { gap: 8 } });
