import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, Dialog, HelperText, IconButton, Portal, Text, TextInput } from 'react-native-paper';

import { LimitNotice } from '@/features/common/LimitNotice';
import { giveLoginAccess, type LoginAccess } from '@/api/access';
import type { InviteRole } from '@/api/admin';
import { addStaff, employmentPayload, staffContactPreview, type StaffContact } from '@/api/staff';
import { sendLoginLink } from '@/api/teaching';
import { useActive, useAuth, useSetting } from '@/auth/AuthProvider';
import { Screen, SectionTitle } from '@/components/ui';
import { EMAIL_LOGIN } from '@/config';
import { AccessResultDialog } from '@/features/access/LoginAccess';
import { EmploymentForm, type EmploymentFields, emptyEmployment } from '@/features/staff/EmploymentForm';
import { errorText } from '@/lib/errors';
import { palette, radius, spacing } from '@/theme';

const ROLE_ICONS: Record<InviteRole, string> = {
  teacher: 'human-male-board',
  front_desk: 'desk',
  tutor: 'account-school-outline',
  director_viewer: 'monitor-eye',
  owner: 'account-tie',
};

function RoleCard({ role, selected, onPress, label }: { role: InviteRole; selected: boolean; onPress: () => void; label: string }) {
  const { t } = useTranslation();
  return (
    <Pressable
      testID={`invite-role-${role}`}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.role, selected && styles.roleOn]}
    >
      <MaterialCommunityIcons name={ROLE_ICONS[role] as never} size={26} color={selected ? palette.brand : palette.muted} />
      <View style={{ flex: 1 }}>
        <Text variant="titleSmall" style={{ fontWeight: '700' }}>
          {label}
        </Text>
        <Text variant="bodySmall" style={{ color: palette.muted }}>
          {t(`staff.role_hint.${role}`)}
        </Text>
      </View>
      <MaterialCommunityIcons name={selected ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={selected ? palette.brand : palette.muted} />
    </Pressable>
  );
}

/** Add staff: choose the role, then contact, start date, working time and pay. */
export default function StaffNewScreen() {
  const { t } = useTranslation();
  const { centreId, membership } = useActive();
  const { organisations } = useAuth();
  const canManageOwners = !membership?.organisation_id || organisations.some((o) => o.id === membership.organisation_id);
  const useTutors = useSetting<boolean>('use_tutors', false);
  const [role, setRole] = useState<InviteRole>('teacher');
  const [f, setF] = useState({ full_name: '', phone: '', email: '' });
  const [emp, setEmp] = useState<EmploymentFields>(emptyEmployment('teacher'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [empError, setEmpError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [matchingPerson, setMatchingPerson] = useState<StaffContact | null>(null);
  const [created, setCreated] = useState<{ id: string; name: string } | null>(null);
  const [access, setAccess] = useState<{ name: string; phone: string | null; a: LoginAccess } | null>(null);
  const roles: InviteRole[] = ['teacher', 'front_desk', ...(useTutors ? (['tutor'] as const) : []), 'director_viewer', ...(canManageOwners ? (['owner'] as const) : [])];
  const valid = f.full_name.trim().length >= 2 && (f.phone.trim() !== '' || f.email.trim() !== '');
  const withPay = role !== 'director_viewer';

  const pickRole = (r: InviteRole) => {
    setRole(r);
    setEmp((e) => ({ ...emptyEmployment(r), ...e, pay_type: r === 'teacher' || r === 'tutor' ? e.pay_type : 'monthly' }));
  };

  const save = async (confirmed?: StaffContact) => {
    if (!centreId || busy) return;
    setError(null);
    setEmpError(null);
    setInfo(null);
    let payload = null;
    if (withPay) {
      try {
        payload = employmentPayload(emp, role);
      } catch (e) {
        setEmpError(t(`employment.invalid.${(e as Error).message}`));
        return;
      }
    }
    setBusy(true);
    try {
      if (!confirmed) {
        const match = await staffContactPreview(centreId, f.phone, f.email, f.full_name);
        if (match) {
          setMatchingPerson(match);
          return;
        }
      }
      const staff = await addStaff(centreId, { ...f, full_name: confirmed?.full_name ?? f.full_name, role }, payload, confirmed?.id);
      const person = { name: staff.full_name, phone: staff.phone };
      setCreated({ id: staff.id, name: person.name });
      if (staff.has_account) {
        setInfo(t('staff.existing_login_kept'));
      } else if (!EMAIL_LOGIN) {
        try {
          setAccess({ ...person, a: await giveLoginAccess(staff.profile_id, centreId, true) });
        } catch (e) {
          setInfo(t('staff.link_failed', { error: errorText(t, e) }));
        }
      } else if (staff.email) {
        try {
          const r = await sendLoginLink(staff.id);
          setInfo(t(r.sent === 'invite' ? 'staff.link_sent' : 'staff.reset_sent', { email: r.email }));
        } catch (e) {
          setInfo(t('staff.link_failed', { error: errorText(t, e) }));
        }
      } else setInfo(t('staff.sms_login_hint'));
      setF({ full_name: '', phone: '', email: '' });
      setEmp(emptyEmployment(role));
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="staff-new-screen">
      <Stack.Screen options={{
        headerShown: true,
        title: t('staff.add'),
        headerLeft: () => <IconButton icon="arrow-left" accessibilityLabel={t('staff.back_to_list')}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/staff')} />,
      }} />
      <LimitNotice limits={['max_staff', 'max_teachers']} />
      <AccessResultDialog name={access?.name ?? ''} phone={access?.phone} access={access?.a ?? null} onClose={() => setAccess(null)} />
      <Portal>
        <Dialog visible={!!matchingPerson} onDismiss={() => setMatchingPerson(null)} style={{ width: '92%', maxWidth: 480, alignSelf: 'center' }}>
          <Dialog.Title>{t(matchingPerson?.same_name === false ? 'staff.name_differs_title' : 'staff.contact_match_title')}</Dialog.Title>
          {matchingPerson && <Dialog.Content style={{ gap: 8 }}>
            <Text testID="staff-match-text">
              {matchingPerson.same_name === false
                ? t('staff.name_differs_body', { typed: f.full_name.trim(), name: matchingPerson.full_name })
                : t('staff.contact_match_body', { name: matchingPerson.full_name })}
            </Text>
            <View>
              <Text style={{ fontWeight: '700' }}>{matchingPerson.full_name}</Text>
              <Text variant="bodySmall">{[matchingPerson.phone, matchingPerson.email].filter(Boolean).join(' · ')}</Text>
              {matchingPerson.roles?.length ? <Text variant="bodySmall">{matchingPerson.roles.map((r) => t(`roles.${r}`)).join(', ')}</Text> : null}
            </View>
          </Dialog.Content>}
          {/* another name: changing the contact is the normal way out, the known person only on purpose and under the own name */}
          <Dialog.Actions style={{ flexWrap: 'wrap' }}>
            <Button mode={matchingPerson?.same_name === false ? 'contained' : 'text'} testID="staff-change-contact" onPress={() => setMatchingPerson(null)}>
              {t(matchingPerson?.same_name === false ? 'staff.change_contact' : 'common.cancel')}
            </Button>
            <Button mode={matchingPerson?.same_name === false ? 'text' : 'contained'} testID="staff-confirm-person" onPress={() => {
              const person = matchingPerson;
              setMatchingPerson(null);
              if (person) void save(person);
            }}>{matchingPerson?.same_name === false ? t('staff.it_is_person', { name: matchingPerson.full_name }) : t('staff.confirm_person')}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      {created ? (
        <Card mode="outlined" testID="staff-new-done" style={{ borderColor: palette.success }}>
          <Card.Title title={t('staff.added', { name: created.name })} titleNumberOfLines={2} left={() => <MaterialCommunityIcons name="check-circle" size={28} color={palette.success} />} />
          <Card.Content>
            {info ? (
              <HelperText type="info" testID="invite-info">
                {info}
              </HelperText>
            ) : null}
          </Card.Content>
          <Card.Actions style={{ flexWrap: 'wrap' }}>
            <Button onPress={() => router.replace('/staff')}>{t('staff.back_to_list')}</Button>
            <Button onPress={() => setCreated(null)} testID="staff-new-another">
              {t('staff.add_another')}
            </Button>
            <Button mode="contained" onPress={() => router.replace(`/staff-member/${created.id}`)} testID="staff-new-open">
              {t('staff.open_file')}
            </Button>
          </Card.Actions>
        </Card>
      ) : <>

      <SectionTitle>{t('staff.step_role')}</SectionTitle>
      <View style={styles.roles}>
        {roles.map((r) => (
          <RoleCard key={r} role={r} selected={role === r} onPress={() => pickRole(r)} label={r === 'owner' ? t('staff.co_manager') : t(`roles.${r === 'director_viewer' ? 'director_viewer_short' : r}`)} />
        ))}
      </View>
      {role === 'owner' ? <HelperText type="info" testID="invite-owner-hint">{t('staff.co_manager_hint')}</HelperText> : null}
      {role === 'front_desk' ? <HelperText type="info">{t('staff.rights.invite_hint')}</HelperText> : null}
      {role === 'director_viewer' ? <HelperText type="info">{t('director.invite_hint')}</HelperText> : null}

      <SectionTitle>{t('staff.step_person')}</SectionTitle>
      <Card mode="outlined">
        <Card.Content style={{ gap: 8, paddingTop: 12 }}>
          <TextInput testID="invite-name" autoComplete="off" mode="outlined" label={`${t('common.name')} *`} value={f.full_name} onChangeText={(v) => setF((x) => ({ ...x, full_name: v }))} />
          <TextInput
            testID="invite-phone" autoComplete="off"
            mode="outlined"
            label={t('common.phone')}
            value={f.phone}
            onChangeText={(v) => setF((x) => ({ ...x, phone: v }))}
            keyboardType="phone-pad"
            left={<TextInput.Affix text="+237" />}
          />
          <TextInput
            testID="invite-email" autoComplete="off"
            mode="outlined"
            label={t('common.email')}
            value={f.email}
            onChangeText={(v) => setF((x) => ({ ...x, email: v }))}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Text variant="bodySmall" style={{ color: palette.muted }}>
            {t('staff.invite_hint')}
          </Text>
        </Card.Content>
      </Card>

      {withPay ? (
        <>
          <SectionTitle>{t('staff.step_contract')}</SectionTitle>
          <Card mode="outlined">
            <Card.Content style={{ paddingTop: 12 }}>
              <EmploymentForm value={emp} onChange={setEmp} role={role} error={empError} />
            </Card.Content>
          </Card>
        </>
      ) : null}

      {error ? <HelperText type="error" testID="invite-error">{error}</HelperText> : null}
      <Button testID="invite-save" mode="contained" icon="account-plus" loading={busy} disabled={busy || !valid} onPress={() => void save()} style={{ marginTop: spacing.sm }}>
        {t('staff.add')}
      </Button>
      </>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  roles: { gap: spacing.sm },
  role: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1.5, borderColor: palette.line, backgroundColor: '#FFFFFF' },
  roleOn: { borderColor: palette.brand, backgroundColor: palette.brandSoft },
});
