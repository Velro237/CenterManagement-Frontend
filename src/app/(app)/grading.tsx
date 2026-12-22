import { router, useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { List } from 'react-native-paper';

import { listToGrade } from '@/api/teacher';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';

export default function GradingTab() {
  const { t } = useTranslation();
  const state = useAsync(() => listToGrade(), []);
  useReloadOnReturn(state.reload, useFocusEffect);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="grading-screen">
      <AsyncView state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={t('grading.none')} icon="check-decagram" />
          ) : (
            <>
              {rows.map((s) => (
                <List.Item
                  key={s.id}
                  testID="to-grade-row"
                  title={`${s.student?.full_name ?? ''} · ${s.assignment?.title ?? ''}`}
                  description={`${formatDate(s.submitted_at)} · ${t(`grading.status.${s.status}`)}${s.ai_score != null ? ` · IA ${s.ai_score}/${s.assignment?.max_score}` : ''}`}
                  left={(p) => <List.Icon {...p} icon={s.status === 'ai_graded' ? 'robot' : 'clipboard-text-clock'} />}
                  onPress={() => router.push(`/submission/${s.id}`)}
                />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
