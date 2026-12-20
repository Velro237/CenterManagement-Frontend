import { router, useFocusEffect } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { Button, Chip, List } from 'react-native-paper';

import { myBooks } from '@/api/books';
import { LEVELS } from '@/api/exams';
import { getCatalogue, isExerciseTabItem, SKILL_ORDER } from '@/api/learning';
import { myLearnerProfile } from '@/api/learner';
import { myStudy, studyScope } from '@/api/languages';
import { getStudentHome } from '@/api/student';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { itemIcon } from '@/features/learn/icons';
import { LearnerPassCard } from '@/features/learner/LearnerPassCard';
import { PassCard } from '@/features/student/StudentHome';
import { languagesOf } from '@/lib/levels';
import { useAsync, useReloadOnFocus } from '@/lib/useAsync';
import { LockedNotice } from '@/features/student/LockedNotice';

/** Learning area: global + centre content for a level; locked items lead to the level pass. */
export default function LearnTab() {
  const { t } = useTranslation();
  const { centreId, role, membership } = useActive();
  const isStudent = role === 'student';
  const home = useAsync(() => getStudentHome(centreId!), [centreId], !!centreId && isStudent);
  const [picked, setPicked] = useState<string | null>(null);
  const [pickedLang, setPickedLang] = useState<string | null>(null);
  // a student sees only their language(s) and level(s): from their classes, else their waiting list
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
  // a student whose classes in this language have no app content yet (e.g. HSK, custom levels, other languages)
  const noContent = isStudent && enrInLang.length > 0 && enrInLang.every((e) => e.has_app_content === false);
  const cat = useAsync(() => getCatalogue(level, centreId, language), [level, centreId, language], !isStudent || (!home.loading && !study.loading));
  useReloadOnFocus(cat.reload, useFocusEffect);
  const books = useAsync(() => myBooks(centreId!), [centreId], !!centreId);
  // a learner without a centre buys the pass of their own level (no class)
  const online = isStudent && !!membership?.is_platform;
  const learner = useAsync(() => myLearnerProfile(), [], online);
  useReloadOnFocus(learner.reload, useFocusEffect);
  const ownLevelId = study.data?.levels.find((s) => s.language === language && (s.code ?? s.level_key) === level)?.level_id ?? null;

  return (
    <Screen testID="learn-screen" refreshing={cat.loading} onRefresh={cat.reload}>
      {languages.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {languages.map((l) => (
            <Chip key={l} icon="translate" selected={l === language} onPress={() => { setPickedLang(l); setPicked(null); }} testID={`learn-lang-${l}`}>
              {t(`languages.${l}`)}
            </Chip>
          ))}
        </ScrollView>
      ) : null}
      {books.data?.length ? (
        <>
          <SectionTitle>{t('books.my_books')}</SectionTitle>
          {books.data.map((b) => (
            <List.Item
              key={b.id}
              testID={`my-book-${b.id}`}
              title={b.title}
              description={[b.subtitle, b.level_label, t('books.n_pages', { count: b.pages })].filter(Boolean).join(' · ')}
              left={(p) => <List.Icon {...p} icon="book-open-variant" />}
              onPress={() => router.push(`/book/${b.id}`)}
            />
          ))}
        </>
      ) : null}
      {noContent && !books.data?.length ? <EmptyState icon="translate" title={t('learn.no_content_language', { language: t(`languages.${language}`) })} hint={t('learn.no_content_hint')} /> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {levelChoices.map((l) => (
          <Chip key={l} selected={l === level} onPress={() => setPicked(l)} testID={`learn-level-${l}`}>
            {l}
          </Chip>
        ))}
      </ScrollView>
      {isStudent ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
          <Button icon="notebook-edit-outline" mode="text" onPress={() => router.push('/mistakes')} testID="open-mistakes">
            {t('mistakes.title')}
          </Button>
          <Button icon="cards-outline" mode="text" onPress={() => router.push('/review')} testID="open-review">
            {t('review.title')}
          </Button>
          {/* the games (der/die/das, conjugation, …) are German-only for now */}
          {language === 'de' ? (
            <Button icon="gamepad-variant-outline" mode="text" onPress={() => router.push({ pathname: '/games', params: { level } })} testID="open-games">
              {t('games.title')}
            </Button>
          ) : null}
        </ScrollView>
      ) : null}
      <AsyncView state={cat}>
        {(all) => {
          // students find the platform's grammar / vocabulary / level tests in the Übungen tab
          const c = isStudent ? { ...all, items: all.items.filter((i) => !isExerciseTabItem(i)) } : all;
          return (
          <>
            {isStudent && !c.has_pass ? (
              <>
                <LockedNotice />
                {online ? (
                  learner.data && learner.data.language === language && learner.data.level_key === level ? <LearnerPassCard learner={learner.data} /> : null
                ) : home.data && enrInLang.some((e) => e.level === level && e.has_app_content !== false) ? <PassCard data={home.data} /> : null}
              </>
            ) : isStudent ? (
              <StatusChip label={t('learn.unlocked', { level })} color="#0F9D58" />
            ) : null}
            {c.items.length === 0 ? <EmptyState title={t('learn.empty')} /> : null}
            {[
              { key: 'mock', items: c.items.filter((i) => i.kind === 'mock_exam') },
              { key: 'lesson', items: c.items.filter((i) => i.kind === 'lesson') },
              ...SKILL_ORDER.map((s) => ({ key: s, items: c.items.filter((i) => i.kind !== 'lesson' && i.kind !== 'mock_exam' && i.skill === s) })),
            ]
              .filter((g) => g.items.length)
              .map((g) => (
                <React.Fragment key={g.key}>
                  <SectionTitle>{t(`learn.group.${g.key}`)}</SectionTitle>
                  {g.items.map((i) => (
                    <List.Item
                      key={i.id}
                      testID={`learn-item-${i.id}`}
                      title={i.title}
                      description={[i.is_free_sample ? t('learn.free') : null, i.scope === 'centre' ? t('learn.centre_content') : null, i.book_ref, i.best_pct != null ? `${Math.round(i.best_pct)} %` : null]
                        .filter(Boolean)
                        .join(' · ')}
                      left={(p) => <List.Icon {...p} icon={itemIcon(i)} />}
                      right={(p) => (i.locked ? <List.Icon {...p} icon="lock" /> : null)}
                      onPress={() => {
                        if (i.locked && i.skill !== 'sprechen') {
                          const lv = enrInLang.find((e) => e.level === i.level)?.level_id ?? (i.level === level ? ownLevelId : null);
                          if (lv && membership?.materials_model !== 'centre_wholesale') router.push(`/pass/${lv}`);
                          return;
                        }
                        router.push(i.kind === 'mock_exam' ? `/mock/${i.id}` : `/learn/${i.id}`);
                      }}
                    />
                  ))}
                </React.Fragment>
              ))}
          </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}
