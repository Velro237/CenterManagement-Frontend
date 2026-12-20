import { router, useFocusEffect } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { Card, Chip, List, ProgressBar, Text } from 'react-native-paper';

import { LEVELS } from '@/api/exams';
import { myStudy, studyScope } from '@/api/languages';
import { getExerciseCatalogue, type ExerciseArea, type ExerciseTopic } from '@/api/learning';
import { getStudentHome } from '@/api/student';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { LockedNotice } from '@/features/student/LockedNotice';
import { PassCard } from '@/features/student/StudentHome';
import { languagesOf } from '@/lib/levels';
import { useAsync, useReloadOnFocus } from '@/lib/useAsync';

const AREAS: { key: ExerciseArea; icon: string }[] = [
  { key: 'grammar', icon: 'format-text-variant-outline' },
  { key: 'vocab', icon: 'alphabetical-variant' },
  { key: 'test', icon: 'clipboard-check-multiple-outline' },
];

/**
 * Übungen: the platform's own grammar, vocabulary and a Gesamttest per level.
 * App material for self-study, separate from the centre's course (homework, grades, exams on Home).
 */
export default function ExercisesTab() {
  const { t } = useTranslation();
  const { centreId, role, membership } = useActive();
  const isStudent = role === 'student';
  const home = useAsync(() => getStudentHome(centreId!), [centreId], !!centreId && isStudent);
  const [picked, setPicked] = useState<string | null>(null);
  const [pickedLang, setPickedLang] = useState<string | null>(null);
  const study = useAsync(() => myStudy(centreId!), [centreId], !!centreId && isStudent);
  // the level can change meanwhile (online learners edit it themselves)
  useReloadOnFocus(study.reload, useFocusEffect);
  const scope = isStudent ? studyScope(study.data) : null;
  const enrolments = home.data?.enrolments ?? [];
  const languages = scope?.languages.length ? scope.languages : languagesOf(enrolments.length ? enrolments : [{ language: 'de' }]);
  const language = pickedLang && languages.includes(pickedLang) ? pickedLang : (languages[0] ?? 'de');
  const enrInLang = enrolments.filter((e) => (e.language ?? 'de') === language);
  const ownLevels = (scope?.levelsByLanguage[language] ?? []).filter((l) => (LEVELS as readonly string[]).includes(l));
  const levelChoices: readonly string[] = ownLevels.length ? ownLevels : LEVELS;
  const wanted = picked ?? enrInLang.find((e) => e.level)?.level ?? levelChoices[0] ?? 'A1';
  const level = levelChoices.includes(wanted) ? wanted : (levelChoices[0] ?? 'A1');
  const cat = useAsync(() => getExerciseCatalogue(level, language, centreId), [level, language, centreId], !isStudent || (!home.loading && !study.loading));
  useReloadOnFocus(cat.reload, useFocusEffect);

  const open = (i: ExerciseTopic) => {
    if (i.locked) {
      const lv = enrInLang.find((e) => e.level === i.level)?.level_id
        ?? study.data?.levels.find((s) => s.language === language && (s.code ?? s.level_key) === i.level)?.level_id;
      if (lv && membership?.materials_model !== 'centre_wholesale') router.push(`/pass/${lv}`);
      return;
    }
    router.push(`/learn/${i.id}`);
  };

  return (
    <Screen testID="exercises-screen" refreshing={cat.loading} onRefresh={cat.reload}>
      <Card mode="contained" testID="exercises-intro">
        <Card.Title title={t('exercises.intro_title')} titleNumberOfLines={2} />
        <Card.Content>
          <Text variant="bodyMedium">{t('exercises.intro')}</Text>
        </Card.Content>
      </Card>
      {languages.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {languages.map((l) => (
            <Chip key={l} icon="translate" selected={l === language} onPress={() => { setPickedLang(l); setPicked(null); }} testID={`exercises-lang-${l}`}>
              {t(`languages.${l}`)}
            </Chip>
          ))}
        </ScrollView>
      ) : null}
      <AsyncView state={cat}>
        {(c) => {
          const progress = new Map(c.levels.map((l) => [l.level, l]));
          const here = progress.get(level);
          return (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {LEVELS.filter((l) => levelChoices.includes(l) && progress.has(l)).map((l) => {
                  const p = progress.get(l)!;
                  return (
                    <Chip key={l} selected={l === level} onPress={() => setPicked(l)} testID={`exercises-level-${l}`}>
                      {`${l} · ${p.done}/${p.total}`}
                    </Chip>
                  );
                })}
              </ScrollView>
              {c.items.length === 0 ? (
                <EmptyState icon="pencil-box-multiple-outline" title={t('exercises.empty')} />
              ) : (
                <>
                  {here ? (
                    <Card mode="outlined" testID="exercises-progress">
                      <Card.Content style={{ gap: 6 }}>
                        <Text variant="titleSmall">
                          {t('exercises.progress', { level, done: here.done, total: here.total })}
                          {here.avg_pct != null ? ` · ${t('exercises.average', { pct: here.avg_pct })}` : ''}
                        </Text>
                        <ProgressBar progress={here.total ? here.done / here.total : 0} />
                      </Card.Content>
                    </Card>
                  ) : null}
                  {isStudent && !c.has_pass ? (
                    <>
                      <LockedNotice hintKey="exercises.locked_hint" />
                      {home.data && enrInLang.some((e) => e.level === level && e.has_app_content !== false) ? <PassCard data={home.data} /> : null}
                    </>
                  ) : isStudent ? (
                    <StatusChip label={t('learn.unlocked', { level })} color="#0F9D58" />
                  ) : null}
                  {AREAS.map((a) => {
                    const items = c.items.filter((i) => i.area === a.key);
                    if (!items.length) return null;
                    return (
                      <React.Fragment key={a.key}>
                        <SectionTitle>{t(`exercises.area.${a.key}`)}</SectionTitle>
                        {items.map((i) => (
                          <List.Item
                            key={i.id}
                            testID={`exercise-${i.id}`}
                            title={i.title}
                            description={[
                              t('exercises.n_questions', { count: i.questions }),
                              i.is_free_sample ? t('learn.free') : null,
                              i.best_pct != null ? t('exercises.best', { pct: i.best_pct }) : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                            left={(p) => <List.Icon {...p} icon={a.icon} />}
                            right={(p) =>
                              i.locked ? <List.Icon {...p} icon="lock" /> : i.best_pct != null && i.best_pct >= 60 ? <List.Icon {...p} icon="check-circle" color="#0F9D58" /> : null
                            }
                            onPress={() => open(i)}
                          />
                        ))}
                      </React.Fragment>
                    );
                  })}
                </>
              )}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}
