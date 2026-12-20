import { Redirect, router } from 'expo-router';
import React, { Suspense, lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { PENDING_SIGNUP_KEY, signupOptions, type LearnerInput } from '@/api/learner';
import { useAuth } from '@/auth/AuthProvider';
import { AsyncView, Loading, Panel, Screen } from '@/components/ui';
import { LanguageMenu } from '@/features/common/LanguagePicker';
import { uiLanguage } from '@/i18n';
import { useSoloStrings } from '@/i18n/solo';
import { errorText } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { useAsync } from '@/lib/useAsync';


// the form is a chunk of its own (shared by sign-up and profile screens, not needed at start)
const LearnerProfileForm = lazy(() => import('@/features/learner/LearnerProfileForm').then((m) => ({ default: m.LearnerProfileForm })));

/** Sign-up for learners without a language centre: account, then language, level, goal and certificates. */
export default function RegisterScreen() {
  const { t } = useTranslation();
  const { session, ready } = useAuth();
  const opts = useAsync(() => signupOptions(), []);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const strings = useSoloStrings();

  if (ready && session) return <Redirect href="/home" />;
  if (!strings) return <Loading />;

  const submit = async (input: LearnerInput) => {
    setError(null);
    const mail = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return setError(t('errors.email'));
    if (pw.length < 8) return setError(t('auth.password_short'));
    if (pw !== pw2) return setError(t('auth.password_mismatch'));
    setBusy(true);
    try {
      const pending: LearnerInput = { ...input, email: mail };
      const emailRedirectTo = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
      // the learning data travel with the login; the registration finishes on the first sign-in (AuthProvider)
      const { data, error: err } = await supabase.auth.signUp({
        email: mail,
        password: pw,
        options: { emailRedirectTo, data: { full_name: input.full_name.trim(), language: uiLanguage(), [PENDING_SIGNUP_KEY]: pending } },
      });
      if (err) throw err;
      if (data.session) router.replace('/home');
      else setSentTo(mail);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <Screen testID="register-sent">
        <Panel icon="email-check-outline" title={t('solo.confirm_title')}>
          <Text>{t('solo.confirm_hint', { email: sentTo })}</Text>
          <Button mode="contained" onPress={() => router.replace('/login')} testID="register-to-login">{t('auth.back_to_login')}</Button>
        </Panel>
      </Screen>
    );
  }

  return (
    <Screen testID="register-screen" style={styles.container}>
      <View style={styles.titleRow}>
        <Text variant="headlineSmall" style={[styles.title, styles.grow]}>{t('solo.register_title')}</Text>
        <LanguageMenu signedIn={false} />
      </View>
      <Text style={styles.muted}>{t('solo.register_intro')}</Text>
      <Suspense fallback={<Loading />}>
      <AsyncView state={opts}>
        {(o) => (
          <LearnerProfileForm
            options={o}
            askContact
            submitLabel={t('solo.create_account')}
            busy={busy}
            error={error}
            onSubmit={(i) => void submit(i)}
            header={
              <Panel icon="lock-outline" title={t('solo.account')}>
                <View style={styles.fields}>
                  <TextInput testID="register-email" mode="outlined" label={t('auth.email_label')} value={email} onChangeText={setEmail}
                    keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
                  <TextInput testID="register-password" mode="outlined" label={t('auth.password_label')} value={pw} onChangeText={setPw} secureTextEntry autoComplete="new-password" />
                  <TextInput testID="register-password2" mode="outlined" label={t('auth.repeat_password')} value={pw2} onChangeText={setPw2} secureTextEntry autoComplete="new-password" />
                  <HelperText type="info">{t('auth.password_short')}</HelperText>
                </View>
              </Panel>
            }
          />
        )}
      </AsyncView>
      </Suspense>
      <Button mode="text" onPress={() => router.replace('/login')} testID="register-back">{t('solo.have_account')}</Button>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { maxWidth: 640 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
  title: { fontWeight: '800' },
  muted: { opacity: 0.75 },
  fields: { gap: 10 },
});
