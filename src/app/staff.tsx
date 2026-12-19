import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { changeStaffRole, inviteStaff, listStaff, removeStaff, setStaffStatus, type StaffRole, type StaffRow } from '@/api/admin';
import { useActive, useSetting } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { useAsync } from '@/lib/useAsync';

/** Which actions the owner may take on a staff row (mirrors the DB rules). */
export function staffActions(s: StaffRow): { toggle: boolean; changeRole: boolean; remove: boolean } {
  const manageable = !s.is_me && s.role !== 'owner';
  const busyTeacher = s.role === 'teacher' && s.open_classes > 0;
  // only teacher ⇄ front desk can be switched; tutors and remote directors are invited in their role
  return {
    toggle: manageable,
    changeRole: manageable && (s.role === 'teacher' || s.role === 'front_desk') && !busyTeacher,
    remove: manageable && !busyTeacher,
  };
}

function StaffCard({ s, onChanged }: { s: StaffRow; onChanged: () => void }) {
  const { t } = useTranslation();
  const a = useAction();
  // every action that cuts or changes someone's access takes a second tap (one stray click must not lock a colleague out)
  const [confirm, setConfirm] = useState<'toggle' | 'role' | 'remove' | null>(null);
  const can = staffActions(s);
  const act = async (fn: () => Promise<void>) => {
    setConfirm(null);
    await a.run(fn);
    onChanged();
  };
  return (
    <Card mode="outlined" testID={`staff-${s.membership_id}`}>
      <Card.Title
        title={s.full_name}
        subtitle={[t(`roles.${s.role}`), s.phone, s.email].filter(Boolean).join(' · ')}
        right={() => <StatusChip label={t(`staff.status.${s.status}`)} color={s.status === 'active' ? '#0F9D58' : '#C62828'} />}
      />
      <Card.Content>
        <Text variant="bodySmall">
          {s.has_account ? t('staff.account_linked') : t('staff.no_account')}
          {s.role === 'teacher' ? ` · ${t('staff.open_classes', { count: s.open_classes })}` : ''}
        </Text>
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      </Card.Content>
      {can.toggle ? (
        <Card.Actions>
          {s.status === 'active' && confirm === 'toggle' ? (
            <Button compact textColor="#C62828" testID={`staff-toggle-confirm-${s.membership_id}`} disabled={a.busy} onPress={() => void act(() => setStaffStatus(s.membership_id, 'suspended'))}>
              {t('staff.suspend_confirm')}
            </Button>
          ) : (
            <Button
              compact
              testID={`staff-toggle-${s.membership_id}`}
              disabled={a.busy}
              onPress={() => (s.status === 'active' ? setConfirm('toggle') : void act(() => setStaffStatus(s.membership_id, 'active')))}
            >
              {s.status === 'active' ? t('staff.suspend') : t('staff.activate')}
            </Button>
          )}
          {can.changeRole ? (
            confirm === 'role' ? (
              <Button
                compact
                testID={`staff-role-confirm-${s.membership_id}`}
                disabled={a.busy}
                onPress={() => void act(() => changeStaffRole(s.membership_id, s.role === 'teacher' ? 'front_desk' : 'teacher'))}
              >
                {t('staff.role_confirm', { role: t(`roles.${s.role === 'teacher' ? 'front_desk' : 'teacher'}`) })}
              </Button>
            ) : (
              <Button compact testID={`staff-role-${s.membership_id}`} disabled={a.busy} onPress={() => setConfirm('role')}>
                {s.role === 'teacher' ? t('staff.make_front_desk') : t('staff.make_teacher')}
              </Button>
            )
          ) : null}
          {can.remove ? (
            confirm === 'remove' ? (
              <Button
                compact
                textColor="#C62828"
                testID={`staff-remove-confirm-${s.membership_id}`}
                disabled={a.busy}
                onPress={() => void act(() => removeStaff(s.membership_id))}
              >
                {t('staff.remove_confirm')}
              </Button>
            ) : (
              <Button compact testID={`staff-remove-${s.membership_id}`} onPress={() => setConfirm('remove')}>
                {t('staff.remove')}
              </Button>
            )
          ) : null}
          {confirm ? (
            <Button compact testID={`staff-cancel-${s.membership_id}`} onPress={() => setConfirm(null)}>
              {t('common.cancel')}
            </Button>
          ) : null}
        </Card.Actions>
      ) : null}
    </Card>
  );
}

function InviteForm({ centreId, onDone }: { centreId: string; onDone: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState<{ full_name: string; phone: string; email: string; role: StaffRole }>({ full_name: '', phone: '', email: '', role: 'teacher' });
  const useTutors = useSetting<boolean>('use_tutors', false);
  const a = useAction();
  const valid = f.full_name.trim().length >= 2 && (f.phone.trim() !== '' || f.email.trim() !== '');
  return (
    <Card mode="outlined">
      <Card.Title title={t('staff.invite')} subtitle={t('staff.invite_hint')} subtitleNumberOfLines={3} />
      <Card.Content style={{ gap: 8 }}>
        <TextInput
          testID="invite-name"
          mode="outlined"
          label={`${t('common.name')} *`}
          value={f.full_name}
          onChangeText={(v) => setF((x) => ({ ...x, full_name: v }))}
        />
        <TextInput
          testID="invite-phone"
          mode="outlined"
          label={t('common.phone')}
          value={f.phone}
          onChangeText={(v) => setF((x) => ({ ...x, phone: v }))}
          keyboardType="phone-pad"
          left={<TextInput.Affix text="+237" />}
        />
        <TextInput
          testID="invite-email"
          mode="outlined"
          label={t('common.email')}
          value={f.email}
          onChangeText={(v) => setF((x) => ({ ...x, email: v }))}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <SegmentedButtons
          value={f.role}
          onValueChange={(v) => setF((x) => ({ ...x, role: v as StaffRole }))}
          buttons={[
            { value: 'teacher', label: t('roles.teacher'), testID: 'invite-role-teacher' },
            { value: 'front_desk', label: t('roles.front_desk'), testID: 'invite-role-front_desk' },
            ...(useTutors ? [{ value: 'tutor', label: t('roles.tutor'), testID: 'invite-role-tutor' }] : []),
            { value: 'director_viewer', label: t('roles.director_viewer_short'), testID: 'invite-role-director_viewer' },
          ]}
        />
        {f.role === 'director_viewer' ? <HelperText type="info">{t('director.invite_hint')}</HelperText> : null}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          testID="invite-save"
          mode="contained"
          icon="account-plus"
          loading={a.busy}
          disabled={a.busy || !valid}
          onPress={async () => {
            const id = await a.run(() => inviteStaff(centreId, f));
            if (id) {
              setF({ full_name: '', phone: '', email: '', role: f.role });
              onDone();
            }
          }}
        >
          {t('staff.invite')}
        </Button>
      </Card.Content>
    </Card>
  );
}

export default function StaffScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const staff = useAsync(() => listStaff(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="staff-screen" refreshing={staff.loading} onRefresh={staff.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('staff.title') }} />
      {centreId ? <InviteForm centreId={centreId} onDone={() => void staff.reload()} /> : null}
      <SectionTitle>{t('staff.team')}</SectionTitle>
      <AsyncView state={staff}>
        {(rows) => (
          <Row style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            {rows.map((s) => (
              <StaffCard key={s.membership_id} s={s} onChanged={() => void staff.reload()} />
            ))}
          </Row>
        )}
      </AsyncView>
    </Screen>
  );
}
