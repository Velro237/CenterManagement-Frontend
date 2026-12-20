import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, HelperText, Menu, SegmentedButtons, Switch, Text, TextInput } from 'react-native-paper';

import {
  changeStaffRole,
  type InviteRole,
  inviteStaff,
  listStaff,
  removeStaff,
  setStaffRights,
  setStaffStatus,
  STAFF_RIGHTS,
  type StaffRights,
  type StaffRole,
  type StaffRow,
} from '@/api/admin';
import { useActive, useAuth, useSetting } from '@/auth/AuthProvider';
import { AsyncView, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { giveLoginAccess, type LoginAccess } from '@/api/access';
import { sendLoginLink } from '@/api/teaching';
import { EMAIL_LOGIN } from '@/config';
import { AccessResultDialog, LoginAccessButton } from '@/features/access/LoginAccess';
import { supabase } from '@/lib/supabase';
import { errorText } from '@/lib/errors';
import { useAsync } from '@/lib/useAsync';

/** Which actions the owner may take on a staff row (mirrors the DB rules). */
export function staffActions(s: StaffRow, canManageOwners = false): { toggle: boolean; changeRole: boolean; remove: boolean; rights: boolean } {
  const isOwnerRow = s.role === 'owner';
  const manageable = !s.is_me && (!isOwnerRow || canManageOwners);
  const busyTeacher = s.role === 'teacher' && s.open_classes > 0;
  return {
    toggle: manageable,
    // staff roles can be switched among each other; owners are added or removed, never switched
    changeRole: manageable && !isOwnerRow && !busyTeacher,
    remove: manageable && !busyTeacher,
    rights: !s.is_me && s.role === 'front_desk',
  };
}

const SWITCHABLE: StaffRole[] = ['teacher', 'front_desk', 'tutor', 'director_viewer'];

function RightsPanel({ s, onChanged }: { s: StaffRow; onChanged: () => void }) {
  const { t } = useTranslation();
  const a = useAction();
  const [rights, setRights] = useState<StaffRights | null>(s.rights ?? null);
  if (!rights) return null;
  return (
    <View style={{ gap: 2, marginTop: 8 }} testID={`staff-rights-${s.membership_id}`}>
      <Text variant="labelLarge">{t('staff.rights.title')}</Text>
      {STAFF_RIGHTS.map((r) => (
        <View key={r} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyMedium">{t(`staff.rights.${r}`)}</Text>
            <Text variant="bodySmall" style={{ opacity: 0.7 }}>{t(`staff.rights.${r}_hint`)}</Text>
          </View>
          <Switch
            testID={`staff-right-${r}-${s.membership_id}`}
            value={rights[r]}
            disabled={a.busy}
            onValueChange={async (v) => {
              const next = await a.run(() => setStaffRights(s.membership_id, { [r]: v }));
              if (next) {
                setRights(next);
                onChanged();
              }
            }}
          />
        </View>
      ))}
      {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
    </View>
  );
}

function StaffCard({ s, canManageOwners, onChanged }: { s: StaffRow; canManageOwners: boolean; onChanged: () => void }) {
  const { t } = useTranslation();
  const { centreId } = useActive();
  // start password: not for oneself, and a co-manager who already signs in is reset by the platform
  const canGiveAccess = !s.is_me && s.status === 'active' && (s.role !== 'owner' || !s.has_account) && (!!s.phone || !!s.email);
  const a = useAction();
  const useTutors = useSetting<boolean>('use_tutors', false);
  // every action that cuts or changes someone's access takes a second tap (one stray click must not lock a colleague out)
  const [confirm, setConfirm] = useState<'toggle' | 'role' | 'remove' | null>(null);
  const [newRole, setNewRole] = useState<StaffRole | null>(null);
  const [menu, setMenu] = useState(false);
  const [showRights, setShowRights] = useState(false);
  const can = staffActions(s, canManageOwners);
  const targets = SWITCHABLE.filter((r) => r !== s.role && (r !== 'tutor' || useTutors));
  const act = async (fn: () => Promise<void>) => {
    setConfirm(null);
    setNewRole(null);
    await a.run(fn);
    onChanged();
  };
  const restricted = s.rights ? STAFF_RIGHTS.filter((r) => !s.rights![r]).length : 0;
  const [linkMsg, setLinkMsg] = useState<string | null>(null);
  const sendLink = async () => {
    setLinkMsg(null);
    try {
      const r = await sendLoginLink(s.membership_id);
      setLinkMsg(t(r.sent === 'invite' ? 'staff.link_sent' : 'staff.reset_sent', { email: r.email }));
    } catch (e) {
      setLinkMsg(errorText(t, e));
    }
  };
  return (
    <Card mode="outlined" testID={`staff-${s.membership_id}`} style={{ width: '100%' }}>
      <Card.Title
        title={s.full_name}
        titleVariant="titleMedium"
        subtitle={[t(`roles.${s.role}`), s.phone, s.email].filter(Boolean).join(' · ')}
        subtitleNumberOfLines={2}
        right={() => (
          <View style={{ marginRight: 12 }}>
            <StatusChip label={t(`staff.status.${s.status}`)} color={s.status === 'active' ? '#0F9D58' : '#C62828'} />
          </View>
        )}
      />
      <Card.Content>
        <Text variant="bodySmall">
          {s.has_account ? t('staff.account_linked') : t('staff.no_account')}
          {s.role === 'teacher' ? ` · ${t('staff.open_classes', { count: s.open_classes })}` : ''}
          {restricted ? ` · ${t('staff.rights.restricted', { count: restricted })}` : ''}
        </Text>
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        {linkMsg ? (
          <HelperText type="info" testID={`staff-link-msg-${s.membership_id}`}>
            {linkMsg}
          </HelperText>
        ) : null}
        {showRights ? <RightsPanel s={s} onChanged={onChanged} /> : null}
      </Card.Content>
      {can.toggle || can.rights || canGiveAccess ? (
        <Card.Actions style={{ flexWrap: 'wrap' }}>
          {canGiveAccess && centreId ? (
            <LoginAccessButton
              profileId={s.profile_id}
              centreId={centreId}
              name={s.full_name}
              phone={s.phone}
              hasLogin={s.has_account}
              onDone={onChanged}
              testID={`staff-access-${s.membership_id}`}
            />
          ) : null}
          {EMAIL_LOGIN && s.email && !s.is_me && s.status === 'active' ? (
            <Button compact icon="email-send-outline" testID={`staff-send-link-${s.membership_id}`} onPress={() => void sendLink()}>
              {s.has_account ? t('staff.send_reset') : t('staff.send_link')}
            </Button>
          ) : null}
          {can.rights ? (
            <Button compact icon="shield-account-outline" testID={`staff-rights-toggle-${s.membership_id}`} onPress={() => setShowRights((v) => !v)}>
              {showRights ? t('staff.rights.hide') : t('staff.rights.title')}
            </Button>
          ) : null}
          {can.toggle ? (
            s.status === 'active' && confirm === 'toggle' ? (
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
            )
          ) : null}
          {can.changeRole && targets.length ? (
            confirm === 'role' && newRole ? (
              <Button compact testID={`staff-role-confirm-${s.membership_id}`} disabled={a.busy} onPress={() => void act(() => changeStaffRole(s.membership_id, newRole))}>
                {t('staff.role_confirm', { role: t(`roles.${newRole}`) })}
              </Button>
            ) : (
              <Menu
                visible={menu}
                onDismiss={() => setMenu(false)}
                anchor={
                  <Button compact icon="swap-horizontal" testID={`staff-role-${s.membership_id}`} disabled={a.busy} onPress={() => setMenu(true)}>
                    {t('staff.change_role')}
                  </Button>
                }
              >
                {targets.map((r) => (
                  <Menu.Item
                    key={r}
                    testID={`staff-role-${r}-${s.membership_id}`}
                    title={t(`roles.${r}`)}
                    onPress={() => {
                      setMenu(false);
                      setNewRole(r);
                      setConfirm('role');
                    }}
                  />
                ))}
              </Menu>
            )
          ) : null}
          {can.remove ? (
            confirm === 'remove' ? (
              <Button compact textColor="#C62828" testID={`staff-remove-confirm-${s.membership_id}`} disabled={a.busy} onPress={() => void act(() => removeStaff(s.membership_id))}>
                {t('staff.remove_confirm')}
              </Button>
            ) : (
              <Button compact testID={`staff-remove-${s.membership_id}`} onPress={() => setConfirm('remove')}>
                {t('staff.remove')}
              </Button>
            )
          ) : null}
          {confirm ? (
            <Button
              compact
              testID={`staff-cancel-${s.membership_id}`}
              onPress={() => {
                setConfirm(null);
                setNewRole(null);
              }}
            >
              {t('common.cancel')}
            </Button>
          ) : null}
        </Card.Actions>
      ) : null}
    </Card>
  );
}

function InviteForm({ centreId, canManageOwners, onDone }: { centreId: string; canManageOwners: boolean; onDone: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState<{ full_name: string; phone: string; email: string; role: InviteRole }>({ full_name: '', phone: '', email: '', role: 'teacher' });
  const useTutors = useSetting<boolean>('use_tutors', false);
  const a = useAction();
  const valid = f.full_name.trim().length >= 2 && (f.phone.trim() !== '' || f.email.trim() !== '');
  const [info, setInfo] = useState<string | null>(null);
  const [access, setAccess] = useState<{ name: string; phone: string | null; a: LoginAccess } | null>(null);
  return (
    <Card mode="outlined">
      <AccessResultDialog name={access?.name ?? ''} phone={access?.phone} access={access?.a ?? null} onClose={() => setAccess(null)} />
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
          onValueChange={(v) => setF((x) => ({ ...x, role: v as InviteRole }))}
          buttons={[
            { value: 'teacher', label: t('roles.teacher'), testID: 'invite-role-teacher' },
            { value: 'front_desk', label: t('roles.front_desk'), testID: 'invite-role-front_desk' },
            ...(useTutors ? [{ value: 'tutor', label: t('roles.tutor'), testID: 'invite-role-tutor' }] : []),
            { value: 'director_viewer', label: t('roles.director_viewer_short'), testID: 'invite-role-director_viewer' },
            ...(canManageOwners ? [{ value: 'owner', label: t('staff.co_manager'), testID: 'invite-role-owner' }] : []),
          ]}
        />
        {f.role === 'owner' ? <HelperText type="info" testID="invite-owner-hint">{t('staff.co_manager_hint')}</HelperText> : null}
        {f.role === 'front_desk' ? <HelperText type="info">{t('staff.rights.invite_hint')}</HelperText> : null}
        {f.role === 'director_viewer' ? <HelperText type="info">{t('director.invite_hint')}</HelperText> : null}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        {info ? (
          <HelperText type="info" testID="invite-info">
            {info}
          </HelperText>
        ) : null}
        <Button
          testID="invite-save"
          mode="contained"
          icon="account-plus"
          loading={a.busy}
          disabled={a.busy || !valid}
          onPress={async () => {
            setInfo(null);
            const id = await a.run(() => inviteStaff(centreId, f));
            if (id) {
              const email = f.email.trim();
              const person = { name: f.full_name.trim(), phone: f.phone.trim() || null };
              setF({ full_name: '', phone: '', email: '', role: f.role });
              if (!EMAIL_LOGIN) {
                // no e-mail: the login is created at once with a start password to pass on
                try {
                  const { data: m } = await supabase.from('memberships').select('profile_id').eq('id', String(id)).single();
                  setAccess({ ...person, a: await giveLoginAccess(m!.profile_id as string, centreId) });
                } catch (e) {
                  setInfo(t('staff.link_failed', { error: errorText(t, e) }));
                }
              } else if (email) {
                try {
                  const r = await sendLoginLink(String(id));
                  setInfo(t(r.sent === 'invite' ? 'staff.link_sent' : 'staff.reset_sent', { email: r.email }));
                } catch (e) {
                  setInfo(t('staff.link_failed', { error: errorText(t, e) }));
                }
              } else setInfo(t('staff.sms_login_hint'));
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
  const { centreId, membership } = useActive();
  const { organisations } = useAuth();
  // outside a network the owner manages co-managers; in a network only the network head does
  const canManageOwners = !membership?.organisation_id || organisations.some((o) => o.id === membership.organisation_id);
  const staff = useAsync(() => listStaff(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="staff-screen" refreshing={staff.loading} onRefresh={staff.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('staff.title') }} />
      {centreId ? <InviteForm centreId={centreId} canManageOwners={canManageOwners} onDone={() => void staff.reload()} /> : null}
      <SectionTitle>{t('staff.team')}</SectionTitle>
      <AsyncView state={staff}>
        {(rows) => (
          <View style={{ gap: 10 }}>
            {rows.map((s) => (
              <StaffCard key={s.membership_id} s={s} canManageOwners={canManageOwners} onChanged={() => void staff.reload()} />
            ))}
          </View>
        )}
      </AsyncView>
    </Screen>
  );
}
