import { router, Stack, useFocusEffect } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Icon, IconButton, Text } from 'react-native-paper';

import { listTeachers, weekdayShort } from '@/api/classes';
import { addDays, groupByDay, mondayOf, weekTimetable } from '@/api/scheduling';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { ScheduleViewToggle, useScheduleView, WeekGrid } from '@/features/planning/scheduleView';
import { AddTimetableEntry } from '@/features/scheduling/AddTimetableEntry';
import { useRight } from '@/features/staff/useRights';
import { formatDate, isoDate } from '@/lib/format';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';

/** Week timetable: staff see the whole centre (filter by room or teacher), teachers and tutors their own sessions. */
/** Tutors cannot open the class screen (no access to class data): practice → practice sheet, lesson → tutor class view. */
function sessionHref(role: string | null, s: { id: string; class_id: string; kind: string }): string {
  if (role === 'tutor') return s.kind === 'practice' ? `/practice/${s.id}` : `/practice/class/${s.class_id}`;
  return `/class/${s.class_id}`;
}

export default function TimetableScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const isStaff = role === 'owner' || role === 'front_desk';
  const scheduleRight = useRight('schedule');
  const canSchedule = isStaff && scheduleRight;
  const [adding, setAdding] = useState<{ date: string; time: string } | null>(null);
  const [week, setWeek] = useState(() => mondayOf(isoDate()));
  const [room, setRoom] = useState('');
  const [teacher, setTeacher] = useState('');
  const [view, setView] = useScheduleView();
  const tt = useAsync(() => weekTimetable(centreId!, week, room, teacher), [centreId, week, room, teacher], !!centreId);
  useReloadOnReturn(tt.reload, useFocusEffect);
  const teachers = useAsync(() => listTeachers(centreId!), [centreId], !!centreId && isStaff);
  useReloadOnReturn(teachers.reload, useFocusEffect);
  return (
    <Screen testID="timetable-screen" refreshing={tt.loading} onRefresh={tt.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('sched.timetable') }} />
      <Row style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        <IconButton icon="chevron-left" testID="week-prev" onPress={() => setWeek((w) => addDays(w, -7))} />
        <Text testID="week-label" style={{ flex: 1, textAlign: 'center' }}>{t('sched.week_of', { from: formatDate(week), to: formatDate(addDays(week, 6)) })}</Text>
        <IconButton icon="chevron-right" testID="week-next" onPress={() => setWeek((w) => addDays(w, 7))} />
      </Row>
      <AsyncView state={tt}>
        {(d) =>
          !d.enabled ? (
            <EmptyState
              title={t('sched.off')}
              hint={t('sched.off_hint')}
              action={
                role === 'owner' ? (
                  <Button icon="cog-outline" testID="timetable-open-settings" onPress={() => router.push('/settings')}>
                    {t('sched.open_settings')}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              {isStaff ? (
                <Row style={{ flexWrap: 'wrap' }}>
                  {d.rooms_enabled ? (
                    <Picker
                      testID="filter-room"
                      label={t('classes.room')}
                      value={room}
                      onChange={setRoom}
                      options={[{ value: '', label: t('common.all') }, ...d.rooms.map((r) => ({ value: r.id, label: r.name }))]}
                    />
                  ) : null}
                  <Picker
                    testID="filter-teacher"
                    label={t('classes.teacher')}
                    value={teacher}
                    onChange={setTeacher}
                    options={[{ value: '', label: t('common.all') }, ...(teachers.data ?? []).map((p) => ({ value: p.id, label: p.full_name }))]}
                  />
                  {d.can_edit ? (
                    <Button icon="door" testID="open-rooms" onPress={() => router.push('/rooms')}>
                      {t('sched.rooms_title')}
                    </Button>
                  ) : null}
                  <Button icon="account-clock" testID="open-availability" onPress={() => router.push('/availability')}>
                    {t('planning.team')}
                  </Button>
                  <Button icon="magnify" testID="open-free-resources" onPress={() => router.push('/free-resources')}>
                    {t('planning.free_title')}
                  </Button>
                </Row>
              ) : (
                <Button icon="account-clock" testID="open-my-availability" style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/availability')}>
                  {t('planning.my_availability')}
                </Button>
              )}
              <Row style={{ flexWrap: 'wrap' }}>
                <ScheduleViewToggle value={view} onChange={setView} />
                {canSchedule ? <Button icon="plus" mode="contained-tonal" onPress={() => setAdding({ date: week < isoDate() ? isoDate() : week, time: '08:00' })} testID="timetable-add">
                  {t('sched.add_session')}
                </Button> : null}
              </Row>
              {d.sessions.length === 0 && view === 'list' ? <EmptyState title={t('sched.empty_week')} /> : null}
              {view === 'grid' ? (
                <WeekGrid week={week} today={isoDate()} variant="centre" sessions={d.sessions} onOpen={(s) => router.push(sessionHref(role, s))} onAdd={canSchedule ? (date, time) => setAdding({ date, time }) : undefined} />
              ) : null}
              {view === 'list' && groupByDay(d.sessions).map((day) => (
                <View key={day.date} style={{ gap: 6 }}>
                  <SectionTitle>{`${weekdayShort(new Date(`${day.date}T00:00:00Z`).getUTCDay() || 7)} ${formatDate(day.date)}`}</SectionTitle>
                  {day.sessions.map((s) => (
                    <Card key={s.id} mode="outlined" testID={`tt-${s.id}`} onPress={() => router.push(sessionHref(role, s))}>
                      <Card.Title
                        title={`${s.start}–${s.end} · ${s.class_name}`}
                        subtitle={[
                          s.room,
                          s.teacher,
                          s.students != null ? t('planning.students_n', { count: s.students }) : null,
                          s.kind === 'practice' ? t('tutor.practice') : null,
                          s.conflict_types?.includes('absent') ? t('sched.conflict_absent', { teacher: s.teacher ?? '' }) : null,
                          s.conflict_types?.includes('unavailable') ? t('sched.conflict_unavailable', { teacher: s.teacher ?? '' }) : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                        subtitleNumberOfLines={3}
                        right={() =>
                          s.conflict ? (
                            <View testID={`tt-conflict-${s.id}`} style={{ paddingRight: 12 }}>
                              <Icon source="alert" size={20} color="#b3261e" />
                            </View>
                          ) : null
                        }
                      />
                    </Card>
                  ))}
                </View>
              ))}
            </>
          )
        }
      </AsyncView>
      {canSchedule && centreId && adding ? <AddTimetableEntry
        centreId={centreId} initialDate={adding.date} initialTime={adding.time} room={room} teacher={teacher}
        onClose={() => setAdding(null)} onSaved={() => { setAdding(null); void tt.reload(); }}
      /> : null}
    </Screen>
  );
}
