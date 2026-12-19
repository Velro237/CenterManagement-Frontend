import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, Icon, Text } from 'react-native-paper';

import { currentOrNext, mySchedule, type MySession } from '@/api/planning';
import { addDays } from '@/api/scheduling';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** "Today", "Tomorrow" or the date. */
export function dayLabel(t: TFunction, date: string, today: string): string {
  if (date === today) return t('planning.today');
  if (date === addDays(today, 1)) return t('planning.tomorrow');
  return formatDate(date);
}

/** One line under the time: class · room · teacher. */
export function sessionLine(t: TFunction, s: MySession): string {
  return [
    s.class_name,
    s.room ? t('planning.at_room', { room: s.room }) : null,
    s.teacher ? t('planning.with_teacher', { teacher: s.teacher }) : null,
    s.kind === 'practice' ? t('planning.practice') : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * Student (own) or parent (studentId): the session now or next, e.g. "Today 10:00–11:30 · A1 in Salle 1 · with Prof. X",
 * with the planned topic, and a link to the full timetable.
 */
export function MyScheduleCard({ centreId, studentId }: { centreId: string; studentId?: string }) {
  const { t } = useTranslation();
  const state = useAsync(() => mySchedule(centreId, { days: 7, studentId }), [centreId, studentId], !!centreId);
  const d = state.data;
  if (!d) return null;
  const cur = currentOrNext(d);
  const todayCancelled = d.sessions.filter((s) => s.date === d.today && s.status === 'cancelled');
  return (
    <Card mode="outlined" testID="my-schedule-card">
      <Card.Content style={{ gap: 4 }}>
        {cur ? (
          <>
            <Text variant="labelLarge" testID="my-schedule-when">
              {cur.now ? t('planning.now') : t('planning.next')}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon source="calendar-clock" size={22} />
              <Text variant="titleMedium" testID="my-schedule-time">
                {`${dayLabel(t, cur.session.date, d.today)} ${cur.session.start}–${cur.session.end}`}
              </Text>
            </View>
            <Text testID="my-schedule-line">{sessionLine(t, cur.session)}</Text>
            {cur.session.planned || cur.session.topic ? (
              <Text variant="bodySmall" testID="my-schedule-topic">
                {t('planning.planned_topic', { topic: cur.session.planned ?? cur.session.topic })}
              </Text>
            ) : null}
          </>
        ) : (
          <Text testID="my-schedule-empty">{t('planning.no_sessions')}</Text>
        )}
        {todayCancelled.map((s) => (
          <Text key={s.id} variant="bodySmall" style={{ color: '#B3261E' }} testID={`my-schedule-cancelled-${s.id}`}>
            {`${t('planning.cancelled')}: ${s.start} ${s.class_name}`}
          </Text>
        ))}
      </Card.Content>
      <Card.Actions>
        <Button
          icon="calendar-week"
          testID="my-schedule-open"
          onPress={() => router.push(studentId ? `/my-schedule?centre=${centreId}&student=${studentId}` : `/my-schedule?centre=${centreId}`)}
        >
          {t('planning.whole_week')}
        </Button>
      </Card.Actions>
    </Card>
  );
}
