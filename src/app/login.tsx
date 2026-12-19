import { Redirect } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';
import { Screen } from '@/components/ui';
import { APP_NAME, SHOW_DEMO_HINT } from '@/config';
import { LanguagePicker } from '@/features/common/LanguagePicker';
import { normalizePhone } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { errorText } from '@/lib/errors';

export default function LoginScreen() {
  const { t } = useTranslation();
  const { session, ready } = useAuth();
  const [mode, setMode] = useState<'phone' | 'email'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (ready && session) return <Redirect href="/home" />;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  const signInEmail = () =>
    run(async () => {
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (err) throw new Error(t('auth.invalid'));
    });

  const sendCode = () =>
    run(async () => {
      const p = normalizePhone(phone);
      const { error: err } = await supabase.auth.signInWithOtp({ phone: p });
      if (err) throw err;
      setCodeSent(true);
      setInfo(t('auth.code_sent', { phone: p }));
    });

  const verifyCode = () =>
    run(async () => {
      const { error: err } = await supabase.auth.verifyOtp({ phone: normalizePhone(phone), token: code.trim(), type: 'sms' });
      if (err) throw new Error(t('auth.invalid'));
    });

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen style={styles.container}>
        <View style={styles.header}>
          <Text variant="headlineMedium" style={styles.title}>
            {APP_NAME}
          </Text>
          <Text variant="bodyMedium">{t('app.tagline')}</Text>
        </View>
        <Text variant="titleLarge">{t('auth.title')}</Text>
        <SegmentedButtons
          value={mode}
          onValueChange={(v) => setMode(v as 'phone' | 'email')}
          buttons={[
            { value: 'phone', label: t('auth.with_phone'), icon: 'cellphone' },
            { value: 'email', label: t('auth.with_email'), icon: 'email-outline' },
          ]}
        />
        {mode === 'email' ? (
          <View style={styles.form}>
            <TextInput
              testID="login-email"
              label={t('auth.email_label')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              mode="outlined"
            />
            <TextInput
              testID="login-password"
              label={t('auth.password_label')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              mode="outlined"
              onSubmitEditing={signInEmail}
            />
            <Button testID="login-submit" mode="contained" onPress={signInEmail} loading={busy} disabled={busy || !email || !password}>
              {t('auth.sign_in')}
            </Button>
          </View>
        ) : (
          <View style={styles.form}>
            <TextInput
              testID="login-phone"
              label={t('auth.phone_label')}
              placeholder={t('auth.phone_hint')}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              mode="outlined"
              left={<TextInput.Affix text="+237" />}
            />
            {codeSent ? (
              <>
                <TextInput testID="login-code" label={t('auth.code_label')} value={code} onChangeText={setCode} keyboardType="number-pad" mode="outlined" maxLength={6} />
                <Button testID="login-verify" mode="contained" onPress={verifyCode} loading={busy} disabled={busy || code.length < 6}>
                  {t('auth.verify')}
                </Button>
              </>
            ) : (
              <Button testID="login-send-code" mode="contained" onPress={sendCode} loading={busy} disabled={busy || phone.replace(/\D/g, '').length < 9}>
                {t('auth.send_code')}
              </Button>
            )}
          </View>
        )}
        {info ? <HelperText type="info">{info}</HelperText> : null}
        {error ? (
          <HelperText type="error" testID="login-error">
            {error}
          </HelperText>
        ) : null}
        {SHOW_DEMO_HINT ? (
          <Text variant="bodySmall" style={styles.hint}>
            {t('auth.demo_hint')}
          </Text>
        ) : null}
        <LanguagePicker />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { maxWidth: 480 },
  header: { marginTop: 32, marginBottom: 16, gap: 4 },
  title: { fontWeight: '800' },
  form: { gap: 12 },
  hint: { opacity: 0.7 },
});
