import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, List } from 'react-native-paper';

import { formatSchedule } from '@/api/classes';
import { assignmentStats } from '@/api/assignments';
import { getTeacherOverview } from '@/api/teacher';
import { AsyncView, Screen, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { formatDateLong, formatDateTime, formatTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { TeachingPlanCard } from '@/features/planning/TeachingPlanCard';

export function TeacherHome() {
  const { t, i18n } = useTranslation();
  const state = useAsync(() => getTeacherOverview(), []);
  const digest = useAsync(() => assignmentStats(null), []);
  return (
    <Screen refreshing={state.loading} onRefresh={() => {
        void state.reload();
        void digest.reload();
      }} testID="teacher-home">
      <AsyncView state={state}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard icon="clipboard-check-outline" tone={d.to_grade > 0 ? 'warn' : 'good'} label={t('teacher.to_grade')} value={d.to_grade} />
              <StatCard icon="calendar-alert" tone={d.unmarked_sessions > 0 ? 'bad' : 'good'} label={t('teacher.unmarked')} value={d.unmarked_sessions} />
            </StatGrid>
            <TeachingPlanCard />
            {digest.data?.length ? (
              <>
                <SectionTitle>{t('assignments.digest')}</SectionTitle>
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
                    left={(p) => <List.Icon {...p} icon={x.missing > 0 ? 'alert-circle-outline' : x.to_grade > 0 ? 'clipboard-edit-outline' : 'clipboard-check-outline'} />}
                    onPress={() => router.push(`/assignment/${x.id}`)}
                  />
                ))}
              </>
            ) : null}
            <SectionTitle>{t('teacher.today')}</SectionTitle>
            {d.today.length === 0 ? <List.Item title={t('teacher.no_sessions_today')} left={(p) => <List.Icon {...p} icon="coffee" />} /> : null}
            {d.today.map((s) => (
              <Card key={s.id} mode="outlined">
                <Card.Title title={`${formatTime(s.start_time)}–${formatTime(s.end_time)} · ${s.class_name}`} subtitle={s.marked > 0 ? t('teacher.marked', { count: s.marked }) : s.topic ?? ''} />
                <Card.Actions>
                  <Button testID={`take-attendance-${s.id}`} mode="contained" icon="account-check" onPress={() => router.push(`/attendance/${s.id}`)}>
                    {t('teacher.take_attendance')}
                  </Button>
                </Card.Actions>
              </Card>
            ))}
            <SectionTitle>{t('teacher.my_classes')}</SectionTitle>
            {d.classes.map((c) => (
              <List.Item
                key={c.id}
                title={`${c.level_label ?? c.level ?? ''} · ${c.name}`}
                description={`${c.students} · ${formatSchedule(c.schedule)}`}
                left={(p) => <List.Icon {...p} icon="google-classroom" />}
                onPress={() => router.push(`/class/${c.id}`)}
              />
            ))}
            <SectionTitle>{t('teacher.upcoming')}</SectionTitle>
            {d.upcoming.slice(0, 8).map((s) => (
              <List.Item key={s.id} title={`${formatDateLong(s.date, i18n.language)} · ${formatTime(s.start_time)}`} description={s.class_name} left={(p) => <List.Icon {...p} icon="calendar" />} />
            ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
