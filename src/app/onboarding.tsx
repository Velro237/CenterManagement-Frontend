import { router, Stack } from 'expo-router';
import React, { Suspense, lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { myLearnerProfile, PENDING_SIGNUP_KEY, pendingSignup, registerLearner, signupOptions, type LearnerInput } from '@/api/learner';
import { useAuth } from '@/auth/AuthProvider';
import { AsyncView, Loading, Screen } from '@/components/ui';
import { useSoloStrings } from '@/i18n/solo';
import { errorText } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { useAsync } from '@/lib/useAsync';


// the form is a chunk of its own (shared by sign-up and profile screens, not needed at start)
const LearnerProfileForm = lazy(() => import('@/features/learner/LearnerProfileForm').then((m) => ({ default: m.LearnerProfileForm })));

/**
 * Learning without a centre for a signed-in person: first registration (e.g. after a phone login
 * without any centre) and later changes of language, level, goal or certificates.
 */
export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { profile, session, memberships, refresh, setActive } = useAuth();
  const data = useAsync(async () => {
    const [options, learner] = await Promise.all([signupOptions(), myLearnerProfile()]);
    return { options, learner };
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = memberships.some((m) => m.is_platform);
  const strings = useSoloStrings();

  const save = async (input: LearnerInput) => {
    setBusy(true);
    setError(null);
    try {
      const r = await registerLearner(input);
      if (pendingSignup(session?.user.user_metadata)) await supabase.auth.updateUser({ data: { [PENDING_SIGNUP_KEY]: null } });
      if (editing && router.canGoBack()) {
        router.back();
        return;
      }
      await refresh();
      await setActive(r.membership_id);
      router.replace('/home');
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  if (!strings) return <Loading />;
  return (
    <Screen testID="onboarding-screen" style={styles.container}>
      <Stack.Screen options={{ headerShown: true, title: editing ? t('solo.edit_title') : t('solo.onboarding_title') }} />
      {!editing ? <Text style={styles.muted}>{t('solo.onboarding_intro')}</Text> : null}
      <Suspense fallback={<Loading />}>
      <AsyncView state={data}>
        {({ options, learner }) => {
          const pending = pendingSignup(session?.user.user_metadata);
          const initial: Partial<LearnerInput> = learner
            ? { full_name: profile?.full_name, phone: profile?.phone, language: learner.language, level_key: learner.level_key, goal: learner.goal,
                goal_note: learner.goal_note, certificates: learner.certificates }
            : pending ?? { full_name: profile?.full_name, phone: profile?.phone };
          return (
            <LearnerProfileForm
              options={options}
              initial={initial}
              askContact
              askEmail={!profile?.email}
              submitLabel={editing ? t('common.save') : t('solo.start')}
              busy={busy}
              error={error}
              onSubmit={(i) => void save(i)}
            />
          );
        }}
      </AsyncView>
      </Suspense>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { maxWidth: 640 },
  muted: { opacity: 0.75 },
});
