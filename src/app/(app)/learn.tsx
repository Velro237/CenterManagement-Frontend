import { router, useFocusEffect } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { Button, Chip, List } from 'react-native-paper';

import { LEVELS } from '@/api/exams';
import { getCatalogue, SKILL_ORDER } from '@/api/learning';
import { getStudentHome } from '@/api/student';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { itemIcon } from '@/features/learn/icons';
import { PassCard } from '@/features/student/StudentHome';
import { useAsync, useReloadOnFocus } from '@/lib/useAsync';

/** Learning area: global + centre content for a level; locked items lead to the level pass. */
export default function LearnTab() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const isStudent = role === 'student';
  const home = useAsync(() => getStudentHome(centreId!), [centreId], !!centreId && isStudent);
  const [picked, setPicked] = useState<string | null>(null);
  const level = picked ?? home.data?.enrolments[0]?.level ?? 'A1';
  const cat = useAsync(() => getCatalogue(level, centreId), [level, centreId], !isStudent || !home.loading);
  useReloadOnFocus(cat.reload, useFocusEffect);

  return (
    <Screen testID="learn-screen" refreshing={cat.loading} onRefresh={cat.reload}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {LEVELS.map((l) => (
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
          <Button icon="gamepad-variant-outline" mode="text" onPress={() => router.push({ pathname: '/games', params: { level } })} testID="open-games">
            {t('games.title')}
          </Button>
        </ScrollView>
      ) : null}
      <AsyncView state={cat}>
        {(c) => (
          <>
            {isStudent && !c.has_pass ? (
              <>
                <EmptyState icon="lock" title={t('learn.locked')} hint={t('learn.locked_hint')} />
                {home.data && home.data.enrolments[0]?.level === level ? <PassCard data={home.data} /> : null}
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
                          const lv = home.data?.enrolments.find((e) => e.level === i.level)?.level_id;
                          if (lv) router.push(`/pass/${lv}`);
                          return;
                        }
                        router.push(i.kind === 'mock_exam' ? `/mock/${i.id}` : `/learn/${i.id}`);
                      }}
                    />
                  ))}
                </React.Fragment>
              ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
