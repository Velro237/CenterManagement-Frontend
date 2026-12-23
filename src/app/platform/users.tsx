import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, Searchbar, Text, TextInput } from 'react-native-paper';

import { duplicateContacts, revokeSessions, searchUsers, setMembershipStatus, type UserHit, type UserMembership } from '@/api/admin';
import { useAuth } from '@/auth/AuthProvider';
import { TabChips } from '@/components/filters';
import { AsyncView, EmptyState, Panel, Row, Screen, StatusChip } from '@/components/ui';
import { ConfirmButton, contactLine, EditPersonButton } from '@/features/platform/people';
import { useAction } from '@/features/platform/useAction';
import { useAsync } from '@/lib/useAsync';
import { isPlatformRole, type Role } from '@/navigation/roles';
import { palette } from '@/theme';

function PersonCard({ u, onChanged }: { u: UserHit; onChanged: () => Promise<void> }) {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const a = useAction();
  // suspending asks for a reason right where it happens
  const [suspend, setSuspend] = useState<UserMembership | null>(null);
  const [reason, setReason] = useState('');
  const setStatus = async (m: UserMembership, status: 'active' | 'suspended') => {
    const ok = await a.run(async () => { await setMembershipStatus(m.membership_id, status, reason.trim()); return true; });
    if (!ok) return;
    setSuspend(null);
    setReason('');
    await onChanged();
  };
  const team = u.memberships.some((m) => isPlatformRole(m.role as Role));
  return (
    <Panel
      title={u.full_name}
      testID={`user-${u.id}`}
      right={
        <Row>
          {!team ? <EditPersonButton person={{ profile_id: u.id, name: u.full_name, phone: u.phone, email: u.email }} onSaved={() => void onChanged()} testID={`user-edit-${u.id}`} /> : null}
          {u.has_account && u.id !== profile?.id ? <ConfirmButton icon="logout-variant" label={t('people.end_sessions')} text={t('people.end_sessions_text', { name: u.full_name })} onConfirm={() => revokeSessions(u.id)} testID={`user-sessions-${u.id}`} /> : null}
        </Row>
      }
    >
      <Text variant="bodySmall" style={styles.muted}>{contactLine(t, u)}</Text>
      {u.memberships.map((m) => (
        <View key={m.membership_id} style={styles.line}>
          <Text style={styles.flex}>{[t(`roles.${m.role}`), m.centre_name, m.student_number].filter(Boolean).join(' · ')}</Text>
          <StatusChip label={t(`staff.status.${m.status}`)} color={m.status === 'active' ? '#0F9D58' : '#C62828'} />
          {isPlatformRole(m.role as Role) ? (
            <Button compact onPress={() => router.push('/platform/team')}>{t('team.title')}</Button>
          ) : (
            <Button compact testID={`toggle-${m.membership_id}`} disabled={a.busy} onPress={() => (m.status === 'active' ? setSuspend(m) : void setStatus(m, 'active'))}>
              {m.status === 'active' ? t('staff.suspend') : t('staff.activate')}
            </Button>
          )}
        </View>
      ))}
      {suspend ? (
        <Row>
          <TextInput style={styles.flex} mode="outlined" dense label={t('platform.suspend_reason')} value={reason} onChangeText={setReason} testID="user-reason" />
          <Button onPress={() => setSuspend(null)}>{t('common.cancel')}</Button>
          <Button mode="contained" buttonColor="#C62828" disabled={a.busy || reason.trim().length < 5} onPress={() => void setStatus(suspend, 'suspended')} testID="user-suspend-confirm">{t('staff.suspend')}</Button>
        </Row>
      ) : null}
      {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
    </Panel>
  );
}

/** Contacts used by more than one person: each group with the people behind it. */
function Duplicates() {
  const { t } = useTranslation();
  const d = useAsync(() => duplicateContacts(), []);
  return (
    <AsyncView state={d}>
      {(rows) =>
        rows.length === 0 ? (
          <EmptyState icon="check-circle-outline" title={t('people.no_duplicates')} />
        ) : (
          <>
            <Text style={styles.muted}>{t('people.duplicates_hint')}</Text>
            {rows.map((g) => (
              <Panel key={`${g.kind}:${g.value}`} title={g.value} icon={g.kind === 'phone' ? 'phone' : 'email-outline'} testID="duplicate-group">
                {g.people.map((p) => (
                  <View key={p.id} style={styles.line}>
                    <View style={styles.flex}>
                      <Text style={styles.name}>{p.full_name}</Text>
                      <Text variant="bodySmall" style={styles.muted}>
                        {[contactLine(t, p), ...(p.roles ?? []).map((r) => [t(`roles.${r.role}`), r.centre_name].filter(Boolean).join(' · '))].filter(Boolean).join(' | ')}
                      </Text>
                    </View>
                    <EditPersonButton person={{ profile_id: p.id, name: p.full_name, phone: p.phone ?? null, email: p.email ?? null }} onSaved={() => void d.reload()} testID={`dup-edit-${p.id}`} />
                  </View>
                ))}
              </Panel>
            ))}
          </>
        )
      }
    </AsyncView>
  );
}

export default function PlatformUsersScreen() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'search' | 'duplicates'>('search');
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<UserHit[] | null>(null);
  const a = useAction();
  const search = async () => {
    const r = await a.run(() => searchUsers(q));
    if (r) setRows(r);
  };
  return (
    <Screen testID="platform-users-screen">
      <Stack.Screen options={{ headerShown: true, title: t('people.title') }} />
      <TabChips testID="users-tab" value={tab} onChange={setTab} tabs={[{ value: 'search', label: t('common.search') }, { value: 'duplicates', label: t('people.duplicates') }]} />
      {tab === 'duplicates' ? (
        <Duplicates />
      ) : (
        <>
          <Searchbar testID="user-search" value={q} onChangeText={setQ} placeholder={t('platform.search_users')} onSubmitEditing={() => void search()} onIconPress={() => void search()} />
          {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
          {rows && rows.length === 0 ? <EmptyState icon="account-search" title={t('platform.no_users')} /> : null}
          {(rows ?? []).map((u) => <PersonCard key={u.id} u={u} onChanged={search} />)}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 180 },
  muted: { color: palette.muted },
  name: { fontWeight: '700' },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
});
