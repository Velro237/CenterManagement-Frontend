import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { List } from 'react-native-paper';

import { tutorHome } from '@/api/tutors';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { formatDate, formatTime, isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Tutor home: practice sessions (unmarked past ones first, then upcoming) and assigned courses. */
export function TutorHome() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const state = useAsync(() => tutorHome(centreId!), [centreId], !!centreId);
  const today = isoDate();
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="tutor-home">
      <AsyncView state={state}>
        {(d) => {
          const open = d.sessions.filter((s) => s.date < today && !s.marked);
          const next = d.sessions.filter((s) => s.date >= today);
          return (
            <>
              {open.length ? <SectionTitle>{t('tutor.unmarked')}</SectionTitle> : null}
              {open.map((s) => (
                <List.Item
                  key={s.id}
                  testID={`practice-${s.id}`}
                  title={`${s.class_name} · ${formatDate(s.date)} ${formatTime(s.start_time)}`}
                  left={(p) => <List.Icon {...p} icon="calendar-alert" color="#C62828" />}
                  onPress={() => router.push(`/practice/${s.id}`)}
                />
              ))}
              <SectionTitle>{t('tutor.next_sessions')}</SectionTitle>
              {next.length === 0 ? <EmptyState title={t('tutor.no_sessions')} icon="calendar-blank" /> : null}
              {next.map((s) => (
                <List.Item
                  key={s.id}
                  testID={`practice-${s.id}`}
                  title={`${s.class_name} · ${formatDate(s.date)} ${formatTime(s.start_time)}–${formatTime(s.end_time)}`}
                  description={s.topic ?? undefined}
                  left={(p) => <List.Icon {...p} icon="account-voice" />}
                  right={() => (s.marked ? <StatusChip label={t('tutor.marked')} color="#0F9D58" /> : null)}
                  onPress={() => router.push(`/practice/${s.id}`)}
                />
              ))}
              <SectionTitle>{t('tutor.my_courses')}</SectionTitle>
              {d.classes.map((c) => (
                <List.Item
                  key={c.id}
                  testID={`tutor-class-${c.id}`}
                  title={c.name}
                  description={[c.teacher, t('tutor.students', { count: c.students })].filter(Boolean).join(' · ')}
                  left={(p) => <List.Icon {...p} icon="google-classroom" />}
                  onPress={() => router.push(`/practice/class/${c.id}`)}
                />
              ))}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}
