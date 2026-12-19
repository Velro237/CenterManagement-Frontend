import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { List } from 'react-native-paper';

import { tutorHome } from '@/api/tutors';
import { useActive, useAuth } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Hero, IconBadge, ListCard, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { formatDate, formatDateLong, formatTime, isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Tutor home: practice sessions (unmarked past ones first, then upcoming) and assigned courses. */
export function TutorHome() {
  const { t, i18n } = useTranslation();
  const { centreId, membership } = useActive();
  const { profile } = useAuth();
  const state = useAsync(() => tutorHome(centreId!), [centreId], !!centreId);
  const today = isoDate();
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="tutor-home">
      <Hero
        title={t('student.hello', { name: profile?.full_name?.split(' ')[0] ?? '' })}
        subtitle={[membership?.centre_name, formatDateLong(new Date(), i18n.language)].filter(Boolean).join(' · ')}
        name={profile?.full_name}
      />
      <AsyncView state={state}>
        {(d) => {
          const open = d.sessions.filter((s) => s.date < today && !s.marked);
          const next = d.sessions.filter((s) => s.date >= today);
          return (
            <>
              {open.length ? <SectionTitle>{t('tutor.unmarked')}</SectionTitle> : null}
              {open.length ? (
              <ListCard>
              {open.map((s) => (
                <List.Item
                  key={s.id}
                  testID={`practice-${s.id}`}
                  title={`${s.class_name} · ${formatDate(s.date)} ${formatTime(s.start_time)}`}
                  left={() => <IconBadge icon="calendar-alert" color="#DC2626" />}
                  right={(p) => <List.Icon {...p} icon="chevron-right" />}
                  style={styles.item}
                  onPress={() => router.push(`/practice/${s.id}`)}
                />
              ))}
              </ListCard>
              ) : null}
              <SectionTitle>{t('tutor.next_sessions')}</SectionTitle>
              {next.length === 0 ? <EmptyState title={t('tutor.no_sessions')} icon="calendar-blank" /> : null}
              {next.length ? (
              <ListCard>
              {next.map((s) => (
                <List.Item
                  key={s.id}
                  testID={`practice-${s.id}`}
                  title={`${s.class_name} · ${formatDate(s.date)} ${formatTime(s.start_time)}–${formatTime(s.end_time)}`}
                  description={s.topic ?? undefined}
                  left={() => <IconBadge icon="account-voice" index={5} />}
                  right={() => (s.marked ? <StatusChip label={t('tutor.marked')} color="#059669" /> : null)}
                  style={styles.item}
                  onPress={() => router.push(`/practice/${s.id}`)}
                />
              ))}
              </ListCard>
              ) : null}
              <SectionTitle>{t('tutor.my_courses')}</SectionTitle>
              <ListCard>
              {d.classes.map((c, i) => (
                <List.Item
                  key={c.id}
                  testID={`tutor-class-${c.id}`}
                  title={c.name}
                  description={[c.teacher, t('tutor.students', { count: c.students })].filter(Boolean).join(' · ')}
                  left={() => <IconBadge icon="google-classroom" index={i} />}
                  right={(p) => <List.Icon {...p} icon="chevron-right" />}
                  style={styles.item}
                  onPress={() => router.push(`/practice/class/${c.id}`)}
                />
              ))}
              </ListCard>
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { paddingLeft: 12 },
});
