import { router, useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { List } from 'react-native-paper';

import { formatSchedule, listClasses } from '@/api/classes';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { levelLabel, withLevel } from '@/lib/levels';

export function TeacherClasses() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const state = useAsync(() => listClasses(centreId!), [centreId], !!centreId);
  useReloadOnReturn(state.reload, useFocusEffect);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="teacher-classes">
      <AsyncView state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={t('classes.no_classes')} />
          ) : (
            <>
              {rows.map((c) => (
                <List.Item
                  key={c.id}
                  testID={`class-row-${c.id}`}
                  title={withLevel(levelLabel(t, c.level), c.name)}
                  description={`${c.room ?? ''} · ${formatSchedule(c.schedule)} · ${t('classes.students_count', { count: c.enrolments?.[0]?.count ?? 0 })}`}
                  left={(p) => <List.Icon {...p} icon="google-classroom" />}
                  onPress={() => router.push(`/class/${c.id}`)}
                />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
