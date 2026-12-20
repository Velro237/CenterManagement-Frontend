import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, List, Text } from 'react-native-paper';
import { withLevel } from '@/lib/levels';

import { formatSchedule } from '@/api/classes';
import { formatMinutes, teacherPlanning, type TeachingClass } from '@/api/planning';
import { useActive } from '@/auth/AuthProvider';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

export function planLine(t: TFunction, c: TeachingClass): string {
  if (!c.plan.has_plan) return t('planning.no_plan');
  const p = c.plan;
  return [
    p.on_track ? t('planning.plan_ok', { buffer: formatMinutes(p.buffer_minutes) }) : t('planning.plan_short', { missing: formatMinutes(-p.buffer_minutes) }),
    t('planning.plan_progress', { done: p.items_done, total: p.items }),
  ].join(' · ');
}

/** Teacher / tutor home: own courses with student count, room and seats, plan status, and the week's load. */
export function TeachingPlanCard() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const state = useAsync(() => teacherPlanning(centreId!), [centreId], !!centreId);
  const d = state.data;
  if (!d) return null;
  return (
    <Card mode="outlined" testID="teaching-plan-card">
      <Card.Title
        title={t('planning.teaching')}
        subtitle={[
          t('planning.week_load', { sessions: d.week_sessions, hours: formatMinutes(d.week_minutes) }),
          t('planning.students_total', { count: d.students_total }),
        ].join(' · ')}
        subtitleNumberOfLines={2}
      />
      <Card.Content>
        {d.classes.map((c) => (
          <List.Item
            key={c.id}
            testID={`tp-class-${c.id}`}
            title={withLevel(c.level_label, c.name)}
            description={[
              c.capacity ? t('planning.capacity_of', { count: c.students, capacity: c.capacity }) : t('planning.students_n', { count: c.students }),
              formatSchedule(c.schedule),
              c.room,
              c.next ? t('planning.next_on', { date: formatDate(c.next.date), start: c.next.start }) : null,
              c.role === 'teacher' ? planLine(t, c) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
            descriptionNumberOfLines={4}
            left={(p) => (
              <List.Icon
                {...p}
                icon={!c.plan.has_plan ? 'google-classroom' : c.plan.on_track ? 'check-circle-outline' : 'alert-circle-outline'}
                color={c.plan.has_plan ? (c.plan.on_track ? '#0F9D58' : '#B3261E') : p.color}
              />
            )}
            onPress={() => router.push(`/class/${c.id}`)}
          />
        ))}
        {!d.has_hours ? (
          <Text variant="bodySmall" testID="tp-no-hours">
            {t('planning.no_hours_hint')}
          </Text>
        ) : null}
        {d.absences > 0 ? <Text variant="bodySmall">{t('planning.absences_n', { count: d.absences })}</Text> : null}
      </Card.Content>
      <Card.Actions>
        <Button icon="calendar-week" mode="contained-tonal" testID="tp-week" onPress={() => router.push('/my-schedule')}>
          {t('teacher_week.title')}
        </Button>
        <Button icon="calendar-account" testID="tp-availability" onPress={() => router.push('/availability')}>
          {t('planning.my_availability')}
        </Button>
      </Card.Actions>
    </Card>
  );
}
