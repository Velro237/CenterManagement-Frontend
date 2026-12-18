import { router, useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, List } from 'react-native-paper';

import { myRepSessions, repState } from '@/api/classReps';
import { useSetting } from '@/auth/AuthProvider';
import { formatDate, formatTime } from '@/lib/format';
import { useAsync, useReloadOnFocus } from '@/lib/useAsync';

const ICON = { confirmed: 'check-decagram', submitted: 'clock-outline', rejected: 'close-circle-outline', todo: 'clipboard-edit-outline' } as const;

/** Student home: "class representative" card with today's and yesterday's sessions. Hidden when off or not a rep. */
export function RepSessionsCard() {
  const { t } = useTranslation();
  const repsOn = useSetting<boolean>('use_class_reps', false);
  const state = useAsync(() => myRepSessions(), [], repsOn);
  useReloadOnFocus(state.reload, useFocusEffect);
  if (!repsOn || !state.data?.length) return null;
  return (
    <Card mode="outlined" testID="rep-card">
      <Card.Title title={t('reps.title')} subtitle={t('reps.subtitle')} />
      {state.data.map((s) => {
        const st = repState(s);
        return (
          <List.Item
            key={s.session_id}
            testID={`rep-session-${s.session_id}`}
            title={`${s.class_name} · ${formatDate(s.date)} ${formatTime(s.start_time)}`}
            description={t(`reps.state.${st}`)}
            left={(p) => <List.Icon {...p} icon={ICON[st]} />}
            onPress={st === 'confirmed' ? undefined : () => router.push(`/rep/${s.session_id}`)}
          />
        );
      })}
    </Card>
  );
}
