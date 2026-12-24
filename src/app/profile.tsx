import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, HelperText, List, Text, TextInput } from 'react-native-paper';

import { shownLogin } from '@/api/access';
import { changeMyPassword, profilePatch, updateMyProfile } from '@/api/profile';
import { useAuth } from '@/auth/AuthProvider';
import { Hero, Screen, SectionTitle } from '@/components/ui';
import { LanguagePicker } from '@/features/common/LanguagePicker';
import { AvatarPicker } from '@/features/profile/AvatarPicker';
import { MyContractsCard } from '@/features/staff/MyContracts';
import { RoleSwitcher } from '@/features/common/RoleSwitcher';
import { isPlatformRole } from '@/navigation/roles';
import { errorText } from '@/lib/errors';

function DetailsCard() {
  const { t } = useTranslation();
  const { profile, refresh } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  if (!profile) return null;
  const patch = profilePatch(profile, { full_name: name, phone, email });
  const changed = Object.keys(patch).length > 0;

  const save = async () => {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const p = await updateMyProfile(patch);
      setName(p.full_name);
      setPhone(p.phone ?? '');
      setEmail(p.email ?? '');
      await refresh();
      setSaved(true);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card mode="outlined" testID="profile-details">
      <Card.Title title={t('profile.personal')} />
      <Card.Content style={{ gap: 8 }}>
        <TextInput mode="outlined" label={t('profile.full_name')} value={name} onChangeText={(v) => { setName(v); setSaved(false); }} testID="profile-name" />
        <TextInput
          mode="outlined"
          label={t('profile.phone')}
          value={phone}
          onChangeText={(v) => { setPhone(v); setSaved(false); }}
          keyboardType="phone-pad"
          autoComplete="tel"
          testID="profile-phone"
        />
        <TextInput
          mode="outlined"
          label={t('profile.email')}
          value={email}
          onChangeText={(v) => { setEmail(v); setSaved(false); }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          testID="profile-email"
        />
        <Text variant="bodySmall" style={{ color: '#64748B' }}>
          {t('profile.contact_hint')}
        </Text>
        {error ? <HelperText type="error" testID="profile-error">{error}</HelperText> : null}
        {saved ? <HelperText type="info" testID="profile-saved">{t('profile.saved')}</HelperText> : null}
        <Button mode="contained" icon="content-save-outline" testID="profile-save" loading={busy} disabled={busy || !changed || !name.trim()} onPress={() => void save()}>
          {t('profile.save')}
        </Button>
      </Card.Content>
    </Card>
  );
}

function PasswordCard() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const loginEmail = session?.user.email || null;
  const [current, setCurrent] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const tooShort = pw.length > 0 && pw.length < 8;
  const mismatch = pw2.length > 0 && pw !== pw2;
  const ready = pw.length >= 8 && pw === pw2 && (!loginEmail || current.length > 0);

  const save = async () => {
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await changeMyPassword(loginEmail, current, pw);
      setCurrent('');
      setPw('');
      setPw2('');
      setDone(true);
    } catch (e) {
      setError((e as Error)?.message === 'wrong_password' ? t('profile.wrong_password') : errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card mode="outlined" testID="profile-password">
      <Card.Title title={t('profile.password')} />
      <Card.Content style={{ gap: 8 }}>
        {loginEmail ? (
          <TextInput mode="outlined" secureTextEntry label={t('profile.current_password')} value={current} onChangeText={setCurrent} testID="profile-current-password" autoComplete="current-password" />
        ) : null}
        <TextInput mode="outlined" secureTextEntry label={t('auth.new_password')} value={pw} onChangeText={setPw} testID="profile-new-password" autoComplete="new-password" />
        <TextInput mode="outlined" secureTextEntry label={t('auth.repeat_password')} value={pw2} onChangeText={setPw2} testID="profile-new-password-2" autoComplete="new-password" />
        {tooShort ? <HelperText type="error">{t('auth.password_short')}</HelperText> : null}
        {mismatch ? <HelperText type="error">{t('auth.password_mismatch')}</HelperText> : null}
        {error ? <HelperText type="error" testID="profile-password-error">{error}</HelperText> : null}
        {done ? <HelperText type="info" testID="profile-password-done">{t('profile.password_changed')}</HelperText> : null}
        <Button mode="outlined" icon="lock-reset" testID="profile-password-save" loading={busy} disabled={busy || !ready} onPress={() => void save()}>
          {t('profile.change_password')}
        </Button>
      </Card.Content>
    </Card>
  );
}

/** My profile: every role sees and edits their own details, language and password, and can sign out. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const { profile, session, memberships, signOut, refresh } = useAuth();
  const login = shownLogin(session?.user.email) || session?.user.phone || '';
  return (
    <Screen testID="profile-screen">
      <Stack.Screen options={{ headerShown: true, title: t('profile.title') }} />
      <Hero title={profile?.full_name ?? ''} subtitle={login ? `${t('profile.login')}: ${login}` : undefined} name={profile?.full_name} avatarPath={profile?.avatar_path} />
      {profile ? (
        <Card mode="outlined" testID="profile-photo">
          <Card.Title title={t('avatar.title')} subtitle={t('avatar.hint')} subtitleNumberOfLines={2} />
          <Card.Content>
            <AvatarPicker profileId={profile.id} name={profile.full_name} path={profile.avatar_path} onChanged={() => refresh()} testID="profile-avatar" />
          </Card.Content>
        </Card>
      ) : null}
      <DetailsCard key={profile?.id ?? 'none'} />
      <SectionTitle>{t('profile.language')}</SectionTitle>
      <LanguagePicker persist />
      <PasswordCard />
      {memberships.some((m) => m.role !== 'student' && m.role !== 'parent' && !isPlatformRole(m.role)) ? <MyContractsCard /> : null}
      {memberships.length > 1 ? (
        <RoleSwitcher />
      ) : memberships.length === 1 ? (
        <View>
          <SectionTitle>{t('profile.access')}</SectionTitle>
          <List.Item
            title={`${memberships[0].via_org ? t('org.head_short') : t(`roles.${memberships[0].role}`)}${memberships[0].centre_name ? ` · ${memberships[0].centre_name}` : ''}`}
            left={(p) => <List.Icon {...p} icon="badge-account-horizontal-outline" />}
          />
        </View>
      ) : null}
      <Button testID="profile-sign-out" mode="outlined" icon="logout" onPress={() => void signOut()} style={{ marginTop: 8 }}>
        {t('auth.sign_out')}
      </Button>
      <Button testID="profile-sign-out-all" icon="logout-variant" onPress={() => void signOut(true)}>
        {t('profile.sign_out_all')}
      </Button>
    </Screen>
  );
}
