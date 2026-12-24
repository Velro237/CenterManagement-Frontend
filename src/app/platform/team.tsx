import { Redirect, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Switch, Text } from 'react-native-paper';

import { addTeamMember, type PersonInput, platformTeam, revokeSessions, type TeamMember, updateTeamMember } from '@/api/admin';
import { personValid } from '@/api/orgs';
import { useActive } from '@/auth/AuthProvider';
import { PLATFORM_RIGHTS, type PlatformRight } from '@/auth/types';
import { AsyncView, Panel, Row, Screen, StatusChip } from '@/components/ui';
import { LoginAccessButton } from '@/features/access/LoginAccess';
import { ConfirmButton, contactLine, EMPTY_PERSON, PersonFields, useKnownPeople } from '@/features/platform/people';
import { useAction } from '@/features/platform/useAction';
import { formatDateTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { palette } from '@/theme';

type Rights = Partial<Record<PlatformRight, boolean>>;

function RightSwitches({ value, onToggle, disabled, testID }: { value: Rights; onToggle: (r: PlatformRight, on: boolean) => void; disabled?: boolean; testID: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.rights}>
      {PLATFORM_RIGHTS.map((r) => (
        <View key={r} style={styles.right}>
          <View style={styles.flex}>
            <Text>{t(`team.right.${r}`)}</Text>
            <Text variant="bodySmall" style={styles.muted}>{t(`team.right_hint.${r}`)}</Text>
          </View>
          <Switch value={!!value[r]} disabled={disabled} onValueChange={(v) => onToggle(r, v)} testID={`${testID}-${r}`} />
        </View>
      ))}
    </View>
  );
}

function MemberCard({ m, onSaved }: { m: TeamMember; onSaved: () => Promise<void> }) {
  const { t } = useTranslation();
  const a = useAction();
  const save = (p: Parameters<typeof updateTeamMember>[1]) => a.run(async () => { await updateTeamMember(m.membership_id, p); await onSaved(); });
  const isAdmin = m.role === 'super_admin';
  return (
    <Panel
      title={m.full_name}
      testID={`team-${m.membership_id}`}
      right={
        <Row>
          <StatusChip label={t(`roles.${m.role}`)} color={isAdmin ? palette.brandAccent : palette.brand} />
          {m.status !== 'active' ? <StatusChip label={t(`staff.status.${m.status}`)} color="#C62828" /> : null}
        </Row>
      }
    >
      <Text variant="bodySmall" style={styles.muted}>{[contactLine(t, m), `${t('platform.last_login')}: ${m.last_login_at ? formatDateTime(m.last_login_at) : '–'}`].join(' · ')}</Text>
      {isAdmin ? <Text>{t('team.admin_all')}</Text> : <RightSwitches value={m.permissions} disabled={a.busy} onToggle={(r, on) => void save({ permissions: { [r]: on } })} testID={`team-right-${m.membership_id}`} />}
      {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      {m.is_me ? (
        <Text variant="bodySmall" style={styles.muted}>{t('team.me')}</Text>
      ) : (
        <Row>
          <LoginAccessButton profileId={m.profile_id} centreId={null} name={m.full_name} phone={m.phone} hasLogin={m.has_account} onDone={() => void onSaved()} testID={`team-access-${m.membership_id}`} />
          {m.has_account ? <ConfirmButton icon="logout-variant" label={t('people.end_sessions')} text={t('people.end_sessions_text', { name: m.full_name })} onConfirm={() => revokeSessions(m.profile_id)} testID={`team-sessions-${m.membership_id}`} /> : null}
          <ConfirmButton
            icon="shield-account-outline"
            label={t(isAdmin ? 'team.make_staff' : 'team.make_admin')}
            text={t(isAdmin ? 'team.make_staff_text' : 'team.make_admin_text', { name: m.full_name })}
            onConfirm={async () => { await updateTeamMember(m.membership_id, { role: isAdmin ? 'platform_staff' : 'super_admin' }); await onSaved(); }}
            testID={`team-role-${m.membership_id}`}
          />
          <Button compact icon={m.status === 'active' ? 'account-off-outline' : 'account-check-outline'} disabled={a.busy} onPress={() => void save({ status: m.status === 'active' ? 'suspended' : 'active' })} testID={`team-toggle-${m.membership_id}`}>
            {t(m.status === 'active' ? 'staff.suspend' : 'staff.activate')}
          </Button>
          <ConfirmButton danger icon="account-remove" label={t('people.remove')} text={t('team.remove_text', { name: m.full_name })} onConfirm={async () => { await updateTeamMember(m.membership_id, { remove: true }); await onSaved(); }} testID={`team-remove-${m.membership_id}`} />
        </Row>
      )}
    </Panel>
  );
}

/** Super admins: colleagues of the platform and what each of them may do. */
export default function PlatformTeamScreen() {
  const { t } = useTranslation();
  const { role: myRole } = useActive();
  const team = useAsync(() => platformTeam(), [], myRole === 'super_admin');
  const [form, setForm] = useState<{ person: PersonInput; role: TeamMember['role']; rights: Rights } | null>(null);
  const a = useAction();
  const known = useKnownPeople();
  if (myRole !== 'super_admin') return <Redirect href="/home" />;
  return (
    <Screen testID="platform-team" refreshing={team.loading} onRefresh={team.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('team.title') }} />
      <Row>
        <Text style={[styles.flex, styles.muted]}>{t('team.hint')}</Text>
        <Button mode="contained" icon="account-plus" onPress={() => setForm((f) => (f ? null : { person: EMPTY_PERSON, role: 'platform_staff', rights: { support: true } }))} testID="team-add">{t('team.add')}</Button>
      </Row>
      {form ? (
        <Panel title={t('team.add')} icon="account-plus">
          <PersonFields value={form.person} onChange={(person) => setForm({ ...form, person })} testID="team-new" />
          <SegmentedButtons
            value={form.role}
            onValueChange={(v) => setForm({ ...form, role: v as TeamMember['role'] })}
            buttons={(['platform_staff', 'super_admin'] as const).map((v) => ({ value: v, label: t(`roles.${v}`), testID: `team-new-role-${v}` }))}
          />
          {form.role === 'super_admin' ? (
            <HelperText type="info">{t('team.admin_all')}</HelperText>
          ) : (
            <RightSwitches value={form.rights} onToggle={(r, on) => setForm({ ...form, rights: { ...form.rights, [r]: on } })} testID="team-new-right" />
          )}
          {a.error ? <HelperText type="error" testID="team-error">{a.error}</HelperText> : null}
          <Button
            mode="contained"
            loading={a.busy}
            disabled={a.busy || !personValid(form.person)}
            testID="team-save"
            onPress={async () => {
              const ok = await a.run(async () => {
                const ids = await known.ask([form.person]);
                if (!ids) return false;
                await addTeamMember(form.person, form.role, form.rights, ids[0]);
                return true;
              });
              if (!ok) return;
              setForm(null);
              await team.reload();
            }}
          >
            {t('team.add')}
          </Button>
        </Panel>
      ) : null}
      <AsyncView state={team}>{(rows) => <>{rows.map((m) => <MemberCard key={m.membership_id} m={m} onSaved={team.reload} />)}</>}</AsyncView>
      {known.dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 180 },
  muted: { color: palette.muted },
  rights: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 6 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8, flexGrow: 1, flexBasis: 300 },
});
