import { router, useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Text } from 'react-native-paper';

import { myLearnerProfile } from '@/api/learner';
import { getGamification } from '@/api/polish';
import { getReadiness } from '@/api/practice';
import { getStudentHome } from '@/api/student';
import { useActive, useAuth } from '@/auth/AuthProvider';
import { ActionTile, AsyncView, EmptyState, Hero, Loading, Panel, Screen, TileGrid } from '@/components/ui';
import { LearnerPassCard } from '@/features/learner/LearnerPassCard';
import { TargetExamCard } from '@/features/exams/TargetExamCard';
import { GamificationCard } from '@/features/polish/GamificationCard';
import { ReadinessCard } from '@/features/practice/ReadinessCard';
import { useSoloStrings } from '@/i18n/solo';
import { useAsync, useReloadOnFocus } from '@/lib/useAsync';

/** Home of a learner without a language centre: own language and level, pass, practice, exam goal. */
export function LearnerHome() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const { centreId } = useActive();
  const learner = useAsync(() => myLearnerProfile(), []);
  useReloadOnFocus(learner.reload, useFocusEffect);
  const home = useAsync(() => getStudentHome(centreId!), [centreId], !!centreId);
  useReloadOnFocus(home.reload, useFocusEffect);
  const lp = learner.data;
  const cefr = lp?.scheme === 'cefr' ? lp.level_key : null;
  const readiness = useAsync(() => getReadiness(cefr!, undefined, lp!.language), [cefr, lp?.language], !!cefr);
  const gami = useAsync(() => getGamification(), []);
  const strings = useSoloStrings();

  if (!strings) return <Loading />;
  return (
    <Screen testID="learner-home" refreshing={learner.loading} onRefresh={learner.reload}>
      <Hero
        title={t('student.hello', { name: profile?.full_name ?? '' })}
        titleTestID="home-name"
        subtitle={lp ? t('solo.hero', { language: t(`languages.${lp.language}`), level: lp.level_key }) : t('solo.online')}
        subtitleTestID="home-role"
        name={profile?.full_name}
      />
      <AsyncView state={learner}>
        {(l) =>
          !l ? (
            <EmptyState
              icon="account-school-outline"
              title={t('solo.no_profile')}
              action={<Button mode="contained" onPress={() => router.push('/onboarding')} testID="learner-complete">{t('solo.complete')}</Button>}
            />
          ) : (
            <>
              <Panel
                icon="account-school-outline"
                title={t('solo.my_profile')}
                testID="learner-profile-card"
                right={<Button compact mode="text" icon="pencil" onPress={() => router.push('/onboarding')} testID="learner-edit">{t('common.edit')}</Button>}
              >
                <View style={styles.chips}>
                  <Chip icon="translate" testID="learner-profile-language">{t(`languages.${l.language}`)}</Chip>
                  <Chip icon="stairs" testID="learner-profile-level">{l.level_key}</Chip>
                  <Chip icon="flag-checkered" testID="learner-profile-goal">{t(`solo.goal.${l.goal}`)}</Chip>
                </View>
                {l.goal_note ? <Text style={styles.muted}>{l.goal_note}</Text> : null}
                <Text variant="bodySmall" style={styles.muted} testID="learner-profile-certs">
                  {l.certificates.length
                    ? `${t('solo.certs_held')}: ${l.certificates
                        .map((c) => [c.provider_name, c.language !== l.language ? t(`languages.${c.language}`) : null, c.level_key, c.year].filter(Boolean).join(' '))
                        .join(', ')}`
                    : t('solo.no_certs')}
                </Text>
              </Panel>
              <LearnerPassCard learner={l} />
              {!l.has_app_content ? <EmptyState icon="translate" title={t('learn.no_content_language', { language: t(`languages.${l.language}`) })} hint={t('learn.no_content_hint')} /> : null}
            </>
          )
        }
      </AsyncView>
      <TileGrid>
        <ActionTile icon="school" label={t('tabs.learn')} onPress={() => router.push('/learn')} testID="learner-go-learn" primary />
        <ActionTile icon="calendar-check" label={t('tabs.exams')} onPress={() => router.push('/exams')} index={1} testID="learner-go-exams" />
        <ActionTile icon="cards-outline" label={t('review.title')} onPress={() => router.push('/review')} index={2} testID="learner-go-review" />
        <ActionTile icon="notebook-edit-outline" label={t('mistakes.title')} onPress={() => router.push('/mistakes')} index={3} testID="learner-go-mistakes" />
      </TileGrid>
      {readiness.data ? <ReadinessCard r={readiness.data} /> : null}
      {home.data?.target_exam ? (
        <TargetExamCard target={home.data.target_exam} />
      ) : (
        <Button icon="flag-outline" mode="outlined" onPress={() => router.push('/exams')} testID="home-choose-target">
          {t('exams.target.choose')}
        </Button>
      )}
      {gami.data ? <GamificationCard g={gami.data} classId={null} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  muted: { opacity: 0.7 },
});
