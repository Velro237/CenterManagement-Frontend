import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, List } from 'react-native-paper';

import { formatSchedule } from '@/api/classes';
import { getTeacherOverview } from '@/api/teacher';
import { AsyncView, Screen, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { formatDateLong, formatTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

export function TeacherHome() {
  const { t, i18n } = useTranslation();
  const state = useAsync(() => getTeacherOverview(), []);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="teacher-home">
      <AsyncView state={state}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard icon="clipboard-check-outline" tone={d.to_grade > 0 ? 'warn' : 'good'} label={t('teacher.to_grade')} value={d.to_grade} />
              <StatCard icon="calendar-alert" tone={d.unmarked_sessions > 0 ? 'bad' : 'good'} label={t('teacher.unmarked')} value={d.unmarked_sessions} />
            </StatGrid>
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
