import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Card, Chip, Text } from 'react-native-paper';

import { weekTimetable, type TimetableSession } from '@/api/scheduling';
import { AsyncView, EmptyState, Row, SectionTitle } from '@/components/ui';
import { dayLabel } from '@/features/planning/MyScheduleCard';
import { WeekGrid, type ScheduleView } from '@/features/planning/WeekGrid';
import { isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

function minutes(a: string, b: string): number {
  const [h1, m1] = a.split(':').map(Number);
  const [h2, m2] = b.split(':').map(Number);
  return h2 * 60 + m2 - (h1 * 60 + m1);
}

/** Teacher / tutor: the week as it is taught — which course, when, where, how many students; substitutions and conflicts marked. */
export function TeacherWeek({ centreId, week, view = 'list' }: { centreId: string; week: string; view?: ScheduleView }) {
  const { t } = useTranslation();
  const state = useAsync(() => weekTimetable(centreId, week), [centreId, week], !!centreId);
  const today = isoDate();
  return (
    <AsyncView state={state}>
      {(d) => {
        const rows = d.sessions;
        if (rows.length === 0 && view === 'list') return <EmptyState title={t('sched.empty_week')} icon="calendar-blank-outline" />;
        const days = new Map<string, TimetableSession[]>();
        for (const s of rows) days.set(s.date, [...(days.get(s.date) ?? []), s]);
        const total = rows.filter((s) => s.status !== 'cancelled').reduce((n, s) => n + minutes(s.start, s.end), 0);
        return (
          <>
            <Text testID="tw-total">
              {t('teacher_week.total', { count: rows.length, hours: (total / 60).toFixed(total % 60 ? 1 : 0), classes: new Set(rows.map((s) => s.class_id)).size })}
            </Text>
            {view === 'grid' ? (
              <WeekGrid
                week={week}
                today={today}
                items={rows.map((s) => ({
                  id: s.id,
                  date: s.date,
                  start: s.start,
                  end: s.end,
                  title: s.class_name,
                  lines: [
                    s.room,
                    t('teacher_week.students', { count: s.students ?? 0 }),
                    s.substitute ? t('teacher_week.substitute_for', { teacher: s.class_teacher ?? '' }) : null,
                    s.kind === 'practice' ? t('tutor.practice') : null,
                  ],
                  colorKey: s.class_id,
                  cancelled: s.status === 'cancelled',
                  conflict: s.conflict,
                  onPress: () => router.push(`/class/${s.class_id}`),
                  testID: `twg-${s.id}`,
                }))}
              />
            ) : null}
            {view === 'list' && [...days.entries()].map(([date, list]) => (
              <View key={date} style={{ gap: 6 }}>
                <SectionTitle>{`${t(`planning.wd_${new Date(`${date}T00:00:00Z`).getUTCDay() || 7}`)} · ${dayLabel(t, date, today)}`}</SectionTitle>
                {list.map((s) => (
                  <Card key={s.id} mode="outlined" testID={`tw-${s.id}`} onPress={() => router.push(`/class/${s.class_id}`)} style={date < today ? { opacity: 0.7 } : undefined}>
                    <Card.Title
                      title={`${s.start}–${s.end} · ${s.class_name}`}
                      titleNumberOfLines={2}
                      subtitle={[s.level_label, s.room ? t('teacher_week.room', { room: s.room }) : null, t('teacher_week.students', { count: s.students ?? 0 })]
                        .filter(Boolean)
                        .join(' · ')}
                      subtitleNumberOfLines={2}
                    />
                    {s.substitute || s.conflict || s.kind === 'practice' || s.topic ? (
                      <Card.Content style={{ gap: 4 }}>
                        {s.topic ? <Text variant="bodySmall">{t('planning.planned_topic', { topic: s.topic })}</Text> : null}
                        <Row>
                          {s.kind === 'practice' ? <Chip compact icon="account-voice">{t('tutor.practice')}</Chip> : null}
                          {s.substitute ? (
                            <Chip compact icon="account-switch" testID={`tw-sub-${s.id}`}>
                              {t('teacher_week.substitute_for', { teacher: s.class_teacher ?? '' })}
                            </Chip>
                          ) : null}
                          {s.conflict ? (
                            <Chip compact icon="alert" testID={`tw-conflict-${s.id}`}>
                              {t('teacher_week.conflict')}
                            </Chip>
                          ) : null}
                        </Row>
                      </Card.Content>
                    ) : null}
                  </Card>
                ))}
              </View>
            ))}
          </>
        );
      }}
    </AsyncView>
  );
}
