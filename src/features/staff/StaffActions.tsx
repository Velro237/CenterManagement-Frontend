import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, HelperText, Menu, Switch, Text } from 'react-native-paper';

import { changeStaffRole, removeStaff, setStaffRights, setStaffStatus, STAFF_RIGHTS, type StaffRights, type StaffRole, type StaffRow } from '@/api/admin';
import { sendLoginLink } from '@/api/teaching';
import { useActive, useSetting } from '@/auth/AuthProvider';
import { EMAIL_LOGIN } from '@/config';
import { LoginAccessButton } from '@/features/access/LoginAccess';
import { useAction } from '@/features/platform/useAction';
import { errorText } from '@/lib/errors';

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

/** Everything the owner can do with a staff member: start password / login link, rights, suspend, role, remove. */
export function StaffActions({ s, canManageOwners, onChanged, onRemoved }: { s: StaffRow; canManageOwners: boolean; onChanged: () => void; onRemoved?: () => void }) {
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
    <View testID={`staff-actions-${s.membership_id}`}>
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
      {can.toggle || can.rights || canGiveAccess ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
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
              <Button compact textColor="#C62828" testID={`staff-remove-confirm-${s.membership_id}`} disabled={a.busy} onPress={async () => {
                  setConfirm(null);
                  const ok = await a.run(async () => {
                    await removeStaff(s.membership_id);
                    return true;
                  });
                  if (ok) (onRemoved ?? onChanged)();
                }}>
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
        </View>
      ) : null}
    </View>
  );
}
