import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, List, Searchbar, TextInput } from 'react-native-paper';

import { searchUsers, setMembershipStatus, type UserHit } from '@/api/admin';
import { EmptyState, Row, Screen, StatusChip } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';

export default function PlatformUsersScreen() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [reason, setReason] = useState('');
  const [rows, setRows] = useState<UserHit[] | null>(null);
  const a = useAction();
  const search = async () => {
    const r = await a.run(() => searchUsers(q));
    if (r) setRows(r);
  };
  return (
    <Screen testID="platform-users-screen">
      <Stack.Screen options={{ headerShown: true, title: t('platform.users') }} />
      <Searchbar testID="user-search" value={q} onChangeText={setQ} placeholder={t('platform.search_users')} onSubmitEditing={() => void search()} onIconPress={() => void search()} />
      <TextInput mode="outlined" label={t('platform.suspend_reason')} value={reason} onChangeText={setReason} testID="user-reason" />
      {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      {rows && rows.length === 0 ? <EmptyState icon="account-search" title={t('platform.no_users')} /> : null}
      {(rows ?? []).map((u) => (
        <Card key={u.id} mode="outlined" testID={`user-${u.id}`}>
          <Card.Title title={u.full_name} subtitle={[u.phone, u.email, u.has_account ? null : t('staff.no_account')].filter(Boolean).join(' · ')} />
          <Card.Content>
            {u.memberships.map((m) => (
              <List.Item
                key={m.membership_id}
                title={`${t(`roles.${m.role}`)}${m.centre_name ? ` · ${m.centre_name}` : ''}`}
                description={m.student_number ?? undefined}
                right={() => (
                  <Row>
                    <StatusChip label={t(`staff.status.${m.status}`)} color={m.status === 'active' ? '#0F9D58' : '#C62828'} />
                    {m.role !== 'super_admin' ? (
                      <Button
                        compact
                        testID={`toggle-${m.membership_id}`}
                        disabled={a.busy || (m.status === 'active' && reason.trim().length < 5)}
                        onPress={async () => {
                          await a.run(() => setMembershipStatus(m.membership_id, m.status === 'active' ? 'suspended' : 'active', reason.trim()));
                          await search();
                        }}
                      >
                        {m.status === 'active' ? t('staff.suspend') : t('staff.activate')}
                      </Button>
                    ) : null}
                  </Row>
                )}
              />
            ))}
          </Card.Content>
        </Card>
      ))}
    </Screen>
  );
}
