import { router, useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Button, List, Text } from 'react-native-paper';
import { withLevel } from '@/lib/levels';

import { formatSchedule } from '@/api/classes';
import { assignmentStats } from '@/api/assignments';
import { getTeacherOverview } from '@/api/teacher';
import { useActive, useAuth } from '@/auth/AuthProvider';
import { AsyncView, Hero, IconBadge, ListCard, Panel, Screen, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { formatDate, formatDateTime, formatTime } from '@/lib/format';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { TeachingPlanCard } from '@/features/planning/TeachingPlanCard';
import { ReportsToCommentCard } from '@/features/teacher/ReportsToCommentCard';

export function TeacherHome() {
  const { t } = useTranslation();
  const state = useAsync(() => getTeacherOverview(), []);
  const digest = useAsync(() => assignmentStats(null), []);
  useReloadOnReturn(state.reload, useFocusEffect);
  useReloadOnReturn(digest.reload, useFocusEffect);
  const { profile } = useAuth();
  const { membership } = useActive();
  return (
    <Screen refreshing={state.loading} onRefresh={() => {
        void state.reload();
        void digest.reload();
      }} testID="teacher-home">
      <Hero
        title={t('student.hello', { name: profile?.full_name?.split(' ')[0] ?? '' })}
        subtitle={[membership?.centre_name, formatDate(new Date())].filter(Boolean).join(' · ')}
        name={profile?.full_name}
      />
      <AsyncView state={state}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard icon="clipboard-check-outline" tone={d.to_grade > 0 ? 'warn' : 'good'} label={t('teacher.to_grade')} value={d.to_grade} />
              <StatCard icon="calendar-alert" tone={d.unmarked_sessions > 0 ? 'bad' : 'good'} label={t('teacher.unmarked')} value={d.unmarked_sessions} />
            </StatGrid>
            <TeachingPlanCard />
            <ReportsToCommentCard />
            {digest.data?.length ? (
              <>
                <SectionTitle>{t('assignments.digest')}</SectionTitle>
                <ListCard>
                {digest.data.slice(0, 6).map((x) => (
                  <List.Item
                    key={x.id}
                    testID={`digest-${x.id}`}
                    title={`${x.title} · ${x.class_name}`}
                    description={[
                      x.due_at ? `${t('assignments.due_short')} ${formatDateTime(x.due_at)}` : null,
                      t('assignments.digest_line', { done: x.handed_in, total: x.students }),
                      x.missing ? t('assignments.digest_missing', { count: x.missing }) : null,
                      x.to_grade ? t('assignments.digest_to_grade', { count: x.to_grade }) : null,
                      x.avg_pct != null ? `Ø ${x.avg_pct} %` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    descriptionNumberOfLines={2}
                    left={() => (
                      <IconBadge
                        icon={x.missing > 0 ? 'alert-circle-outline' : x.to_grade > 0 ? 'clipboard-edit-outline' : 'clipboard-check-outline'}
                        color={x.missing > 0 ? '#DC2626' : x.to_grade > 0 ? '#D97706' : '#059669'}
                      />
                    )}
                    right={(p) => <List.Icon {...p} icon="chevron-right" />}
                    style={styles.item}
                    onPress={() => router.push(`/assignment/${x.id}`)}
                  />
                ))}
                </ListCard>
              </>
            ) : null}
            <SectionTitle>{t('teacher.today')}</SectionTitle>
            {d.today.length === 0 ? (
              <ListCard>
                <List.Item title={t('teacher.no_sessions_today')} left={() => <IconBadge icon="coffee" index={3} />} style={styles.item} />
              </ListCard>
            ) : null}
            {d.today.map((s) => (
              <Panel
                key={s.id}
                icon="clock-outline"
                title={`${formatTime(s.start_time)}–${formatTime(s.end_time)} · ${s.class_name}${s.substitute ? ` · ${t('teacher_week.substitute')}` : ''}`}
                right={
                  <Button testID={`take-attendance-${s.id}`} mode="contained" icon="account-check" onPress={() => router.push(`/attendance/${s.id}`)}>
                    {t('teacher.take_attendance')}
                  </Button>
                }
              >
                {s.marked > 0 || s.topic ? <Text style={styles.muted}>{s.marked > 0 ? t('teacher.marked', { count: s.marked }) : s.topic}</Text> : null}
              </Panel>
            ))}
            <SectionTitle>{t('teacher.my_classes')}</SectionTitle>
            <ListCard>
              {d.classes.map((c, i) => (
                <List.Item
                  key={c.id}
                  title={withLevel(c.level_label ?? c.level, c.name)}
                  description={`${c.students} · ${formatSchedule(c.schedule)}`}
                  left={() => <IconBadge icon="google-classroom" index={i} />}
                  right={(p) => <List.Icon {...p} icon="chevron-right" />}
                  style={styles.item}
                  onPress={() => router.push(`/class/${c.id}`)}
                />
              ))}
            </ListCard>
            <SectionTitle>{t('teacher.upcoming')}</SectionTitle>
            <ListCard>
              {d.upcoming.slice(0, 8).map((s) => (
                <List.Item
                  key={s.id}
                  title={`${formatDate(s.date)} · ${formatTime(s.start_time)}`}
                  description={s.substitute ? `${s.class_name} · ${t('teacher_week.substitute')}` : s.class_name}
                  left={() => <IconBadge icon="calendar" index={1} />}
                  onPress={() => router.push(`/class/${s.class_id}`)}
                  style={styles.item}
                />
              ))}
            </ListCard>
          </>
        )}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { paddingLeft: 12 },
  muted: { color: '#64748B' },
});
