import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';

import { giveLoginAccess, type LoginAccess } from '@/api/access';
import type { InviteRole } from '@/api/admin';
import { addStaff, employmentPayload } from '@/api/staff';
import { sendLoginLink } from '@/api/teaching';
import { useActive, useAuth, useSetting } from '@/auth/AuthProvider';
import { Screen, SectionTitle } from '@/components/ui';
import { EMAIL_LOGIN } from '@/config';
import { AccessResultDialog } from '@/features/access/LoginAccess';
import { EmploymentForm, type EmploymentFields, emptyEmployment } from '@/features/staff/EmploymentForm';
import { errorText } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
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
  const [created, setCreated] = useState<{ id: string; name: string } | null>(null);
  const [access, setAccess] = useState<{ name: string; phone: string | null; a: LoginAccess } | null>(null);
  const roles: InviteRole[] = ['teacher', 'front_desk', ...(useTutors ? (['tutor'] as const) : []), 'director_viewer', ...(canManageOwners ? (['owner'] as const) : [])];
  const valid = f.full_name.trim().length >= 2 && (f.phone.trim() !== '' || f.email.trim() !== '');
  const withPay = role !== 'director_viewer';

  const pickRole = (r: InviteRole) => {
    setRole(r);
    setEmp((e) => ({ ...emptyEmployment(r), ...e, pay_type: r === 'teacher' || r === 'tutor' ? e.pay_type : 'monthly' }));
  };

  const save = async () => {
    if (!centreId) return;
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
      const id = await addStaff(centreId, { ...f, role }, payload);
      const person = { name: f.full_name.trim(), phone: f.phone.trim() || null };
      const email = f.email.trim();
      setCreated({ id: String(id), name: person.name });
      if (!EMAIL_LOGIN) {
        // no e-mail login: the account is created at once with a start password to pass on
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
      <Stack.Screen options={{ headerShown: true, title: t('staff.add') }} />
      <AccessResultDialog name={access?.name ?? ''} phone={access?.phone} access={access?.a ?? null} onClose={() => setAccess(null)} />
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
          <Card.Actions>
            <Button onPress={() => setCreated(null)} testID="staff-new-another">
              {t('staff.add_another')}
            </Button>
            <Button mode="contained" onPress={() => router.replace(`/staff-member/${created.id}`)} testID="staff-new-open">
              {t('staff.open_file')}
            </Button>
          </Card.Actions>
        </Card>
      ) : null}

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
          <TextInput testID="invite-name" mode="outlined" label={`${t('common.name')} *`} value={f.full_name} onChangeText={(v) => setF((x) => ({ ...x, full_name: v }))} />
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  roles: { gap: spacing.sm },
  role: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1.5, borderColor: palette.line, backgroundColor: '#FFFFFF' },
  roleOn: { borderColor: palette.brand, backgroundColor: palette.brandSoft },
});
