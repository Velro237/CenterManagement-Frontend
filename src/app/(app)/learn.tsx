import { useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { getStudentHome } from '@/api/student';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { PassCard } from '@/features/student/StudentHome';
import { useAsync, useReloadOnFocus } from '@/lib/useAsync';

/** Learning area. Content (lessons, exercises, AI practice) arrives in M6; access requires an active level pass. */
export default function LearnTab() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const home = useAsync(() => getStudentHome(centreId!), [centreId], !!centreId && role === 'student');
  useReloadOnFocus(home.reload, useFocusEffect);
  if (role !== 'student') {
    return (
      <Screen>
        <EmptyState title={t('tabs.learn')} hint={t('empty.generic')} />
      </Screen>
    );
  }
  return (
    <Screen testID="learn-screen" refreshing={home.loading} onRefresh={home.reload}>
      <AsyncView state={home}>
        {(d) => {
          const enr = d.enrolments[0];
          const active = !!enr && d.passes.some((p) => p.level_id === enr.level_id && p.status === 'active');
          return active ? (
            <EmptyState icon="school" title={t('learn.unlocked', { level: enr.level })} hint={t('learn.coming')} />
          ) : (
            <>
              <EmptyState icon="lock" title={t('learn.locked')} hint={t('learn.locked_hint')} />
              <PassCard data={d} />
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}
