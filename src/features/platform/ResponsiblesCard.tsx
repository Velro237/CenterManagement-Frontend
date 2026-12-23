import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text } from 'react-native-paper';

import { addOwner, type AdminCentre, type OwnerKind, type OwnerRef, type PersonInput, revokeSessions, setMembershipStatus, setOwnerKind } from '@/api/admin';
import { type AdminOrganisation, personValid } from '@/api/orgs';
import { sendLoginLink } from '@/api/teaching';
import { useActive } from '@/auth/AuthProvider';
import { Panel, Row, StatusChip } from '@/components/ui';
import { EMAIL_LOGIN } from '@/config';
import { LoginAccessButton } from '@/features/access/LoginAccess';
import { ConfirmButton, contactLine, EditPersonButton, EMPTY_PERSON, PersonFields, useKnownPeople } from '@/features/platform/people';
import { useAction } from '@/features/platform/useAction';
import { errorText } from '@/lib/errors';
import { palette } from '@/theme';

export const KIND_COLORS: Record<OwnerKind | 'head', string> = { head: '#7C3AED', owner: '#4F46E5', manager: '#0284C7' };

/** Who is responsible for a centre: head of the network, owners, branch managers. Add, correct, replace one person. */
export function ResponsiblesCard({ c, org, onSaved, info, setInfo }: { c: AdminCentre; org?: AdminOrganisation; onSaved: () => Promise<void>; info: string | null; setInfo: (s: string | null) => void }) {
  const { t } = useTranslation();
  const { profileId } = useActive();
  // null = closed; replaces = the person whose place the new one takes
  const [form, setForm] = useState<{ replaces: OwnerRef | null; kind: OwnerKind; person: PersonInput } | null>(null);
  const a = useAction();
  const known = useKnownPeople();
  const open = (replaces: OwnerRef | null) => { a.setError(null); setForm({ replaces, kind: replaces?.kind ?? (org ? 'manager' : 'owner'), person: EMPTY_PERSON }); };
  const sendLink = async (membershipId: string) => {
    setInfo(null);
    try {
      const r = await sendLoginLink(membershipId);
      setInfo(t(r.sent === 'invite' ? 'staff.link_sent' : 'staff.reset_sent', { email: r.email }));
    } catch (e) {
      setInfo(t('staff.link_failed', { error: errorText(t, e) }));
    }
  };
  const save = async () => {
    if (!form) return;
    const saved = await a.run(async () => {
      const ids = await known.ask([form.person]);
      return ids ? addOwner(c.id, form.person, { kind: form.kind, replaces: form.replaces?.membership_id, confirmed: ids[0] }) : null;
    });
    if (!saved) return;
    if (EMAIL_LOGIN && form.person.email?.trim()) await sendLink(saved);
    setInfo(form.replaces ? t('people.replaced', { old: form.replaces.name, name: form.person.full_name.trim() }) : t('people.added', { name: form.person.full_name.trim() }));
    setForm(null);
    await onSaved();
  };
  return (
    <Panel title={t('people.responsibles')} icon="account-tie" testID="responsibles">
      <Text style={styles.muted}>{t('people.responsibles_hint')}</Text>
      {org?.heads.map((h) => (
        <View key={h.id} style={styles.person} testID={`resp-head-${h.id}`}>
          <View style={styles.flex}>
            <Text style={styles.name}>{h.name}</Text>
            <Text variant="bodySmall" style={styles.muted}>{contactLine(t, h)}</Text>
          </View>
          <StatusChip label={`${t('org.head_short')} · ${org.name}`} color={KIND_COLORS.head} />
        </View>
      ))}
      {c.owners.length === 0 ? <HelperText type="error">{t('platform.no_owner')}</HelperText> : null}
      {c.owners.map((o) => (
        <View key={o.membership_id} style={styles.person} testID={`resp-${o.membership_id}`}>
          <View style={styles.flex}>
            <Text style={styles.name}>{o.name}</Text>
            <Text variant="bodySmall" style={styles.muted}>{contactLine(t, o)}</Text>
          </View>
          <StatusChip label={t(`people.kind.${o.kind ?? 'owner'}`)} color={KIND_COLORS[o.kind ?? 'owner']} />
          <Row style={styles.actions}>
            <EditPersonButton person={o} onSaved={() => void onSaved()} testID={`resp-edit-${o.membership_id}`} />
            <Button compact icon="account-switch" onPress={() => open(o)} testID={`resp-replace-${o.membership_id}`}>{t('people.replace')}</Button>
            {org ? (
              <ConfirmButton
                icon="swap-horizontal"
                label={t(o.kind === 'manager' ? 'people.make_owner' : 'people.make_manager')}
                text={t(o.kind === 'manager' ? 'people.make_owner_text' : 'people.make_manager_text', { name: o.name })}
                onConfirm={async () => { await setOwnerKind(o.membership_id, o.kind === 'manager' ? 'owner' : 'manager'); await onSaved(); }}
                testID={`resp-kind-${o.membership_id}`}
              />
            ) : null}
            {/* the own login is changed in the profile: a reset here would sign the admin out */}
            {o.profile_id === profileId ? null : EMAIL_LOGIN && o.email ? (
              <Button compact icon="email-send-outline" onPress={() => void sendLink(o.membership_id)} testID={`owner-link-${o.membership_id}`}>{t('staff.send_link')}</Button>
            ) : o.email || o.phone ? (
              <LoginAccessButton profileId={o.profile_id} centreId={c.id} name={o.name} phone={o.phone} hasLogin={o.has_account} onDone={() => void onSaved()} testID={`owner-access-${o.membership_id}`} />
            ) : null}
            {o.has_account && o.profile_id !== profileId ? (
              <ConfirmButton icon="logout-variant" label={t('people.end_sessions')} text={t('people.end_sessions_text', { name: o.name })} onConfirm={() => revokeSessions(o.profile_id)} testID={`resp-sessions-${o.membership_id}`} />
            ) : null}
            {c.owners.length > 1 ? (
              <ConfirmButton
                danger
                icon="account-off-outline"
                label={t('staff.suspend')}
                text={t('people.suspend_text', { name: o.name })}
                onConfirm={async () => { await setMembershipStatus(o.membership_id, 'suspended', 'responsible person suspended'); await onSaved(); }}
                testID={`resp-suspend-${o.membership_id}`}
              />
            ) : null}
          </Row>
        </View>
      ))}
      {info ? <HelperText type="info" testID="owner-link-info">{info}</HelperText> : null}
      {form ? (
        <View style={styles.form} testID="resp-form">
          <Text variant="titleSmall">{form.replaces ? t('people.replace_title', { name: form.replaces.name }) : t('people.add')}</Text>
          {form.replaces ? <Text variant="bodySmall" style={styles.muted}>{t('people.replace_hint', { name: form.replaces.name })}</Text> : null}
          <PersonFields value={form.person} onChange={(person) => setForm({ ...form, person })} testID="new-owner" />
          <SegmentedButtons
            value={form.kind}
            onValueChange={(v) => setForm({ ...form, kind: v as OwnerKind })}
            buttons={[
              { value: 'owner', label: t('people.kind.owner'), testID: 'new-owner-kind-owner' },
              { value: 'manager', label: t('people.kind.manager'), testID: 'new-owner-kind-manager' },
            ]}
          />
          <Text variant="bodySmall" style={styles.muted}>{t(`people.kind_hint.${form.kind}`)}</Text>
          {a.error ? <HelperText type="error" testID="resp-error">{a.error}</HelperText> : null}
          <Row>
            <Button onPress={() => setForm(null)}>{t('common.cancel')}</Button>
            <Button mode="contained" loading={a.busy} disabled={a.busy || !personValid(form.person)} onPress={() => void save()} testID="add-owner">
              {t(form.replaces ? 'people.replace' : 'people.add')}
            </Button>
          </Row>
        </View>
      ) : (
        <Button mode="contained-tonal" icon="account-plus" style={styles.start} onPress={() => open(null)} testID="resp-add">{t('people.add')}</Button>
      )}
      {known.dialog}
    </Panel>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 200 },
  muted: { color: palette.muted },
  name: { fontWeight: '700' },
  person: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
  actions: { width: '100%', marginLeft: -8 },
  form: { gap: 8, padding: 12, borderRadius: 12, backgroundColor: palette.canvas },
  start: { alignSelf: 'flex-start' },
});
