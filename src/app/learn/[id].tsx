import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { getItem, submitExercise, type ContentItem } from '@/api/learning';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { ExercisePlayer } from '@/features/learn/ExercisePlayer';
import { LessonView } from '@/features/learn/LessonView';
import { SpeakingPractice } from '@/features/learn/SpeakingPractice';
import { WritingTask } from '@/features/learn/WritingTask';
import { supabase } from '@/lib/supabase';
import { useAsync, unwrap } from '@/lib/useAsync';

/** Speaking topics stay usable on the free tier (3 sessions/week), so their title/situation is read from the catalogue. */
async function loadItem(id: string): Promise<ContentItem | null> {
  const item = await getItem(id);
  if (item) return item;
  const topic = unwrap(await supabase.rpc('speaking_topic', { p_item: id })) as unknown as ContentItem | null;
  return topic;
}

export default function LearnItemScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { centreId } = useActive();
  const item = useAsync(() => loadItem(id), [id], !!id);
  return (
    <Screen testID="learn-item">
      <Stack.Screen options={{ headerShown: true, title: item.data?.title ?? t('tabs.learn') }} />
      <AsyncView state={item}>
        {(x) =>
          !x ? (
            <EmptyState icon="lock" title={t('learn.locked')} hint={t('learn.locked_hint')} />
          ) : x.kind === 'lesson' ? (
            <LessonView item={x} />
          ) : x.kind === 'speaking_topic' ? (
            <SpeakingPractice item={x} centreId={centreId} />
          ) : x.skill === 'schreiben' ? (
            <WritingTask item={x} centreId={centreId} />
          ) : (
            <ExercisePlayer item={x} onSubmit={(a) => submitExercise(x.id, a, centreId)} />
          )
        }
      </AsyncView>
    </Screen>
  );
}
