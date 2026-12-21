import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Card, IconButton, Text } from 'react-native-paper';

import { mySchedule, type MySession } from '@/api/planning';
import { addDays, mondayOf } from '@/api/scheduling';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { dayLabel, sessionLine } from '@/features/planning/MyScheduleCard';
import { TeacherWeek } from '@/features/planning/TeacherWeek';
import { ScheduleViewToggle, useScheduleView, WeekGrid } from '@/features/planning/WeekGrid';
import { formatDate, isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Week timetable of a student (own) or of a child (parent): time, room, teacher, planned topic, cancelled sessions.
 *  Teachers and tutors: their own teaching week (courses, rooms, students, substitutions). */
export default function MyScheduleScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ centre?: string; student?: string }>();
  const { centreId: activeCentre, role } = useActive();
  const centreId = params.centre || activeCentre;
  const teaching = !params.student && (role === 'teacher' || role === 'tutor');
  const [week, setWeek] = useState(() => mondayOf(isoDate()));
  const [view, setView] = useScheduleView();
  const state = useAsync(
    () => mySchedule(centreId!, { from: week, days: 7, studentId: params.student }),
    [centreId, week, params.student],
    !!centreId && !teaching,
  );
  return (
    <Screen testID="my-schedule-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: teaching ? t('teacher_week.title') : t('planning.my_schedule') }} />
      <Row style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        <IconButton icon="chevron-left" testID="week-prev" onPress={() => setWeek((w) => addDays(w, -7))} />
        <Text testID="week-label" style={{ flex: 1, textAlign: 'center' }}>{t('sched.week_of', { from: formatDate(week), to: formatDate(addDays(week, 6)) })}</Text>
        <IconButton icon="chevron-right" testID="week-next" onPress={() => setWeek((w) => addDays(w, 7))} />
      </Row>
      <ScheduleViewToggle value={view} onChange={setView} />
      {teaching && centreId ? <TeacherWeek centreId={centreId} week={week} view={view} /> : null}
      {teaching ? null : (
      <AsyncView state={state}>
        {(d) => {
          if (view === 'grid')
            return (
              <WeekGrid
                week={week}
                today={d.today}
                items={d.sessions.map((s) => ({
                  id: s.id,
                  date: s.date,
                  start: s.start,
                  end: s.end,
                  title: s.class_name,
                  lines: [s.room, s.teacher, s.planned ?? s.topic, s.kind === 'practice' ? t('planning.practice') : null],
                  colorKey: s.class_id,
                  cancelled: s.status === 'cancelled',
                  testID: `msg-${s.id}`,
                }))}
              />
            );
          if (d.sessions.length === 0) return <EmptyState title={t('sched.empty_week')} icon="calendar-blank-outline" />;
          const days = new Map<string, MySession[]>();
          for (const s of d.sessions) days.set(s.date, [...(days.get(s.date) ?? []), s]);
          return (
            <>
              {[...days.entries()].map(([date, rows]) => (
                <View key={date} style={{ gap: 6 }}>
                  <SectionTitle>{`${t(`planning.wd_${new Date(`${date}T00:00:00Z`).getUTCDay() || 7}`)} · ${dayLabel(t, date, d.today)}`}</SectionTitle>
                  {rows.map((s) => {
                    const cancelled = s.status === 'cancelled';
                    const topic = s.planned ?? s.topic;
                    return (
                      <Card key={s.id} mode="outlined" testID={`ms-${s.id}`} style={cancelled ? { opacity: 0.6 } : undefined}>
                        <Card.Title
                          title={`${s.start}–${s.end}${cancelled ? ` · ${t('planning.cancelled')}` : ''}`}
                          titleStyle={cancelled ? { textDecorationLine: 'line-through' } : undefined}
                          subtitle={sessionLine(t, s)}
                          subtitleNumberOfLines={2}
                        />
                        {topic ? (
                          <Card.Content>
                            <Text variant="bodySmall">{t('planning.planned_topic', { topic })}</Text>
                          </Card.Content>
                        ) : null}
                      </Card>
                    );
                  })}
                </View>
              ))}
            </>
          );
        }}
      </AsyncView>
      )}
    </Screen>
  );
}
