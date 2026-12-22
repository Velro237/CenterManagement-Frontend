import { router, Stack } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';

import { shownLogin } from '@/api/access';
import { parseAuthHash } from '@/api/teaching';
import { useAuth } from '@/auth/AuthProvider';
import { LanguageMenu } from '@/features/common/LanguagePicker';
import { errorText } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

/**
 * Landing page of the invitation and password e-mails: the link carries a session in the URL fragment;
 * the person chooses a password and is signed in.
 */
export default function SetPasswordScreen() {
  const { t } = useTranslation();
  const { session, ready } = useAuth();
  // the link's fragment is read once, at first render
  const [link] = useState(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location.hash) return null;
    const hash = window.location.hash;
    const bad = !!new URLSearchParams(hash.replace(/^#/, '')).get('error_description');
    return { bad, tokens: bad ? null : parseAuthHash(hash) };
  });
  const [checking, setChecking] = useState(!!link?.tokens);
  const [setSessionFailed, setSetSessionFailed] = useState(false);
  const linkError = (link && !link.tokens) || setSessionFailed || (!checking && ready && !session) ? t('auth.link_invalid') : null;
  const kind = link?.tokens?.type ?? null;
  const firstLogin = session?.user.user_metadata?.must_change_password === true;
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const tokens = link?.tokens;
    if (!tokens) return;
    void supabase.auth.setSession({ access_token: tokens.access_token, refresh_token: tokens.refresh_token }).then(({ error: e }) => {
      if (e) setSetSessionFailed(true);
    }).catch(() => setSetSessionFailed(true)).finally(() => {
      setChecking(false);
      // the tokens must not stay in the address bar / history
      window.history.replaceState(null, '', window.location.pathname);
    });
  }, [link]);

  const tooShort = pw.length > 0 && pw.length < 8;
  const mismatch = pw2.length > 0 && pw !== pw2;
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      // also clears the start-password flag of a login created by the centre
      const { error: e } = await supabase.auth.updateUser({ password: pw, data: { must_change_password: false } });
      if (e) throw e;
      setDone(true);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#F5F7FB' }}>
      <Stack.Screen options={{ headerShown: false, title: t('auth.set_password') }} />
      <Card mode="outlined" style={{ width: '100%', maxWidth: 440 }} testID="set-password">
        <Card.Title title={kind === 'invite' || firstLogin ? t('auth.welcome_set_password') : t('auth.set_password')} titleNumberOfLines={2} right={() => <LanguageMenu signedIn={!!session} />} />
        <Card.Content style={{ gap: 8 }}>
          {linkError ? (
            <>
              <HelperText type="error" testID="set-password-link-error">
                {linkError}
              </HelperText>
              <Button mode="outlined" onPress={() => router.replace('/login')}>
                {t('auth.back_to_login')}
              </Button>
            </>
          ) : done ? (
            <>
              <Text testID="set-password-done">{t('auth.password_set')}</Text>
              <Button mode="contained" testID="set-password-continue" onPress={() => router.replace('/home')}>
                {t('auth.continue')}
              </Button>
            </>
          ) : checking || !session ? (
            <Text>{t('auth.link_checking')}</Text>
          ) : (
            <>
              <Text variant="bodySmall">{t('auth.set_password_hint', { email: shownLogin(session.user.email) })}</Text>
              {firstLogin ? <Text variant="bodySmall" testID="set-password-first">{t('access.must_change')}</Text> : null}
              <TextInput mode="outlined" secureTextEntry label={t('auth.new_password')} value={pw} onChangeText={setPw} testID="new-password" />
              <TextInput mode="outlined" secureTextEntry label={t('auth.repeat_password')} value={pw2} onChangeText={setPw2} testID="new-password-2" />
              {tooShort ? <HelperText type="error">{t('auth.password_short')}</HelperText> : null}
              {mismatch ? <HelperText type="error">{t('auth.password_mismatch')}</HelperText> : null}
              {error ? <HelperText type="error">{error}</HelperText> : null}
              <Button mode="contained" testID="set-password-save" loading={busy} disabled={busy || pw.length < 8 || pw !== pw2} onPress={() => void save()}>
                {t('auth.save_password')}
              </Button>
            </>
          )}
        </Card.Content>
      </Card>
    </View>
  );
}
