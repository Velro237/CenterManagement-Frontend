import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, List, SegmentedButtons, Text } from 'react-native-paper';

import { setEnrolmentResult } from '@/api/certificates';
import { formatSchedule, getClass, listClassStudents } from '@/api/classes';
import { assignmentStats } from '@/api/assignments';
import { generateSessions, listSessions } from '@/api/teacher';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen } from '@/components/ui';
import { formatDate, formatDateTime, formatTime, isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { levelLabel } from '@/lib/levels';

export default function ClassDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role } = useActive();
  const isStaff = role === 'owner' || role === 'front_desk';
  const canTeach = role === 'teacher' || role === 'owner';
  const [view, setView] = useState<'sessions' | 'students' | 'assignments'>(role === 'front_desk' ? 'students' : 'sessions');
  const cls = useAsync(() => getClass(id), [id], !!id);
  const students = useAsync(() => listClassStudents(id), [id], !!id && view === 'students');
  const sessions = useAsync(() => listSessions(id), [id], !!id && view === 'sessions');
  const assignments = useAsync(() => assignmentStats(id), [id], !!id && view === 'assignments');
  const [info, setInfo] = useState<string | null>(null);
  const today = isoDate();

  return (
    <Screen refreshing={cls.loading} onRefresh={cls.reload} testID="class-detail">
      <Stack.Screen options={{ headerShown: true, title: cls.data ? `${levelLabel(t, cls.data.level)} · ${cls.data.name}` : t('classes.details') }} />
      <AsyncView state={cls}>
        {(c) => (
          <Card mode="outlined">
            <Card.Title title={`${levelLabel(t, c.level)} · ${c.name}`} subtitle={`${c.teacher?.full_name ?? '–'} · ${c.room ?? ''} · ${formatSchedule(c.schedule)}`} />
            <Card.Content>
              <Text>
                {formatDate(c.start_date)} → {formatDate(c.end_date)}
              </Text>
            </Card.Content>
            <Card.Actions>
              <Button icon="table" testID="open-gradebook" onPress={() => router.push(`/gradebook/${c.id}`)}>
                {t('gradebook.title')}
              </Button>
            </Card.Actions>
          </Card>
        )}
      </AsyncView>
      <SegmentedButtons
        value={view}
        onValueChange={(v) => setView(v as typeof view)}
        buttons={[
          { value: 'sessions', label: t('sessions.title'), testID: 'class-tab-sessions' },
          { value: 'students', label: t('classes.students'), testID: 'class-tab-students' },
          { value: 'assignments', label: t('assignments.title'), testID: 'class-tab-assignments' },
        ]}
      />
      {view === 'sessions' ? (
        <AsyncView state={sessions}>
          {(rows) => (
            <>
              {rows.length === 0 ? <EmptyState title={t('sessions.none')} /> : null}
              {(isStaff || canTeach) && rows.length === 0 ? (
                <Button
                  mode="outlined"
                  icon="calendar-sync"
                  onPress={async () => {
                    const n = await generateSessions(id);
                    setInfo(t('sessions.generated', { count: n }));
                    void sessions.reload();
                  }}
                >
                  {t('sessions.generate')}
                </Button>
              ) : null}
              {info ? <Text>{info}</Text> : null}
              {rows.map((s) => (
                <List.Item
                  key={s.id}
                  testID={`session-row-${s.id}`}
                  title={`${formatDate(s.date)} · ${formatTime(s.start_time)}–${formatTime(s.end_time)}`}
                  description={`${s.topic ?? ''} · ${t('teacher.marked', { count: s.attendance?.[0]?.count ?? 0 })}`}
                  left={(p) => <List.Icon {...p} icon={s.date === today ? 'calendar-star' : s.date < today ? 'calendar-check' : 'calendar'} />}
                  onPress={canTeach && s.date <= today ? () => router.push(`/attendance/${s.id}`) : () => undefined}
                  right={() =>
                    canTeach && s.date <= today ? (
                      <Button compact mode={s.date === today ? 'contained' : 'text'} onPress={() => router.push(`/attendance/${s.id}`)}>
                        {t('attendance.title')}
                      </Button>
                    ) : null
                  }
                />
              ))}
            </>
          )}
        </AsyncView>
      ) : null}
      {view === 'students' ? (
        <AsyncView state={students}>
          {(rows) => (
            <>
              {isStaff ? (
                <Button icon="certificate-outline" mode="outlined" style={{ alignSelf: 'flex-start' }} testID="class-certificates" onPress={() => router.push({ pathname: '/certificates', params: { classId: id, className: cls.data?.name ?? '' } })}>
                  {t('certs.title')}
                </Button>
              ) : null}
              {rows.map((e) => (
                <List.Item
                  key={e.id}
                  testID={`enrolment-${e.student.id}`}
                  title={e.student.full_name}
                  description={[e.student.phone, t(`enrolment.status.${e.status}`)].filter(Boolean).join(' · ')}
                  left={(p) => <List.Icon {...p} icon={e.status === 'passed' ? 'school' : 'account'} />}
                  right={() =>
                    isStaff || canTeach ? (
                      <Button
                        compact
                        icon={e.status === 'passed' ? 'undo' : 'check'}
                        testID={`mark-passed-${e.student.id}`}
                        onPress={async () => {
                          await setEnrolmentResult(e.id, e.status === 'passed' ? 'active' : 'passed');
                          await students.reload();
                        }}
                      >
                        {e.status === 'passed' ? t('enrolment.undo') : t('enrolment.mark_passed')}
                      </Button>
                    ) : null
                  }
                  onPress={isStaff ? () => router.push(`/student/${e.student.id}`) : undefined}
                />
              ))}
            </>
          )}
        </AsyncView>
      ) : null}
      {view === 'assignments' ? (
        <AsyncView state={assignments}>
          {(rows) => (
            <>
              {canTeach ? (
                <Row>
                  <Button testID="assignment-new" mode="contained" icon="plus" onPress={() => router.push(`/assignment/new?classId=${id}`)}>
                    {t('assignments.new')}
                  </Button>
                </Row>
              ) : null}
              {rows.length === 0 ? <EmptyState title={t('assignments.none')} /> : null}
              {rows.map((a) => (
                <List.Item
                  key={a.id}
                  testID={`assignment-row-${a.id}`}
                  title={a.title}
                  description={[
                    a.due_at ? formatDateTime(a.due_at) : null,
                    t('assignments.digest_line', { done: a.handed_in, total: a.students }),
                    a.missing ? t('assignments.digest_missing', { count: a.missing }) : null,
                    a.late ? t('assignments.digest_late', { count: a.late }) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  left={(p) => <List.Icon {...p} icon={a.type === 'audio' ? 'microphone' : a.type === 'photo' ? 'camera' : a.type === 'exercise' ? 'check-decagram' : 'text-box-outline'} />}
                  onPress={() => router.push(`/assignment/${a.id}`)}
                />
              ))}
            </>
          )}
        </AsyncView>
      ) : null}
    </Screen>
  );
}
