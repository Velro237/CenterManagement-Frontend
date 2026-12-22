import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { KeyboardAvoidingView, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';
import { GradientBox, Screen } from '@/components/ui';
import { loginAddress } from '@/api/access';
import { APP_NAME, EMAIL_LOGIN, SHOW_DEMO_HINT, SMS_LOGIN } from '@/config';
import { LanguageMenu } from '@/features/common/LanguagePicker';
import { uiLanguage } from '@/i18n';
import { errorText } from '@/lib/errors';
import { normalizePhone } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { palette, radius, shadow, spacing } from '@/theme';

export default function LoginScreen() {
  const { t } = useTranslation();
  const { session, ready } = useAuth();
  const { width, height } = useWindowDimensions();
  const wide = width >= 900;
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
    if (busy) return;
    setInfo(null);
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
      // e-mail, or phone number of a login created with a start password
      const { error: err } = await supabase.auth.signInWithPassword({ email: loginAddress(email), password });
      if (err) throw err.code === 'invalid_credentials' ? new Error(t('auth.invalid')) : err;
    });

  // invitation / forgotten password: a link to /set-password is e-mailed
  const forgot = () =>
    run(async () => {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) throw new Error(t('auth.forgot_need_email'));
      const redirectTo = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/set-password` : undefined;
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (err) throw err;
      setInfo(t('auth.forgot_sent', { email: email.trim() }));
    });

  const sendCode = () =>
    run(async () => {
      const p = normalizePhone(phone);
      const { error: err } = await supabase.auth.signInWithOtp({ phone: p, options: { data: { language: uiLanguage() } } });
      if (err) throw err;
      setCodeSent(true);
      setInfo(t('auth.code_sent', { phone: p }));
    });

  const verifyCode = () =>
    run(async () => {
      const { error: err } = await supabase.auth.verifyOtp({ phone: normalizePhone(phone), token: code.trim(), type: 'sms' });
      if (err) throw new Error(t('auth.invalid'));
    });

  const brand = (
        <GradientBox style={wide ? styles.brandWide : styles.brandMobile}>
          <View style={wide ? styles.brandInnerWide : styles.brandInner}>
            <View style={styles.logo}>
              <MaterialCommunityIcons name="school" size={wide ? 34 : 28} color="#FFFFFF" />
            </View>
            <Text variant={wide ? 'displaySmall' : 'headlineMedium'} style={styles.title}>
              {APP_NAME}
            </Text>
            <Text variant={wide ? 'titleMedium' : 'bodyMedium'} style={styles.tagline}>
              {t('app.tagline')}
            </Text>
            {wide ? (
              <View style={styles.icons}>
                {['account-group', 'cash-multiple', 'calendar-check', 'certificate-outline'].map((i) => (
                  <View key={i} style={styles.iconBubble}>
                    <MaterialCommunityIcons name={i as never} size={22} color="#FFFFFF" />
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </GradientBox>
  );

  const form = (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen style={wide ? styles.containerWide : styles.container}>
        {wide ? null : brand}
        <View style={[styles.card, shadow, !wide && styles.cardOverlap]}>
        <View style={styles.titleRow}>
          <Text variant="headlineSmall" style={[styles.cardTitle, styles.grow]}>{t('auth.title')}</Text>
          <LanguageMenu signedIn={false} />
        </View>
        {SMS_LOGIN ? (
        <SegmentedButtons
          value={mode}
          onValueChange={(v) => { setError(null); setInfo(null); setMode(v as 'phone' | 'email'); }}
          buttons={[
            { value: 'phone', label: t('auth.with_phone'), icon: 'cellphone' },
            { value: 'email', label: t('auth.with_email'), icon: 'email-outline' },
          ]}
        />
        ) : null}
        {mode === 'email' || !SMS_LOGIN ? (
          <View style={styles.form}>
            <TextInput
              testID="login-email"
              label={t('access.login_label')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="username"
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
            {EMAIL_LOGIN ? (
              <Button testID="login-forgot" mode="text" compact disabled={busy} onPress={forgot}>
                {t('auth.forgot')}
              </Button>
            ) : (
              <Text variant="bodySmall" testID="login-forgot-hint">{t('access.forgot_hint')}</Text>
            )}
          </View>
        ) : (
          <View style={styles.form}>
            <TextInput
              testID="login-phone"
              label={t('auth.phone_label')}
              placeholder={t('auth.phone_hint')}
              value={phone}
              onChangeText={(v) => { setPhone(v); setCode(''); setCodeSent(false); setInfo(null); setError(null); }}
              disabled={busy}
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
        <Button testID="login-register" mode="outlined" icon="account-plus-outline" onPress={() => router.push('/register')}>
          {t('solo.register_cta')}
        </Button>
        {SHOW_DEMO_HINT ? (
          <Text variant="bodySmall" style={styles.hint}>
            {t('auth.demo_hint')}
          </Text>
        ) : null}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );

  if (!wide) return form;
  return (
    <View style={[styles.flex, styles.split, { minHeight: height }]}>
      {brand}
      {form}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
  flex: { flex: 1, backgroundColor: palette.canvas },
  split: { flexDirection: 'row' },
  brandMobile: { marginTop: spacing.md, paddingTop: 32, paddingBottom: 64 },
  brandWide: { borderRadius: 0, flex: 1, justifyContent: 'center' },
  brandInner: { paddingHorizontal: spacing.xl, gap: 6 },
  brandInnerWide: { maxWidth: 520, alignSelf: 'center', padding: 48, gap: 12 },
  logo: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontWeight: '800', color: '#FFFFFF' },
  tagline: { color: 'rgba(255,255,255,0.88)' },
  icons: { flexDirection: 'row', gap: 12, marginTop: 24 },
  iconBubble: { width: 48, height: 48, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  container: { maxWidth: 480 },
  cardOverlap: { marginTop: -56, marginHorizontal: spacing.sm },
  containerWide: { maxWidth: 460, justifyContent: 'center', flexGrow: 1 },
  card: { backgroundColor: '#FFFFFF', borderRadius: radius.lg, padding: spacing.xl, gap: spacing.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  cardTitle: { fontWeight: '800' },
  form: { gap: 12 },
  hint: { opacity: 0.7 },
});
