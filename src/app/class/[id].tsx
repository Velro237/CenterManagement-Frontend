import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, IconButton, List, SegmentedButtons, Text } from 'react-native-paper';

import { setEnrolmentResult } from '@/api/certificates';
import { formatSchedule, getClass, listClassStudents } from '@/api/classes';
import { assignmentStats } from '@/api/assignments';
import { generateSessions, listSessions } from '@/api/teacher';
import { allocatePasses } from '@/api/centreConfig';
import { useActive, useModule, useSetting } from '@/auth/AuthProvider';
import { MessageClassDialog } from '@/features/classes/MessageClassDialog';
import { TutorsSection } from '@/features/tutors/TutorsSection';
import { ClassRepsSection } from '@/features/classReps/ClassRepsSection';
import { AssessmentsSection } from '@/features/assessments/AssessmentsSection';
import { ClassScheduleDialog, MoveSessionDialog } from '@/features/scheduling/ScheduleDialogs';
import { AsyncView, EmptyState, Row, Screen } from '@/components/ui';
import { formatDate, formatDateTime, formatTime, formatXAF, isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { levelLabel } from '@/lib/levels';
import { errorText } from '@/lib/errors';

export default function ClassDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role, membership } = useActive();
  const homework = useModule('homework');
  const parentsModule = useModule('parents');
  const parentsPolicy = useSetting<string>('parents', 'none');
  const parentsOn = parentsModule && parentsPolicy !== 'none';
  const useTutors = useSetting<boolean>('use_tutors', false);
  const useReps = useSetting<boolean>('use_class_reps', false);
  const assessOn = useModule('assessment_plan');
  const reportsOn = useModule('reports');
  const textbooksOn = useModule('textbooks');
  const canAllocate = useModule('materials_pack') && membership?.materials_model === 'centre_wholesale';
  const isStaff = role === 'owner' || role === 'front_desk';
  const canTeach = role === 'teacher' || role === 'owner';
  const [view, setView] = useState<'sessions' | 'students' | 'assignments'>(role === 'front_desk' ? 'students' : 'sessions');
  const cls = useAsync(() => getClass(id), [id], !!id);
  const students = useAsync(() => listClassStudents(id), [id], !!id && view === 'students');
  const sessions = useAsync(() => listSessions(id), [id], !!id && view === 'sessions');
  const assignments = useAsync(() => assignmentStats(id), [id], !!id && view === 'assignments');
  const [info, setInfo] = useState<string | null>(null);
  const [allocMsg, setAllocMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msgOpen, setMsgOpen] = useState(false);
  const useRooms = useSetting<boolean>('use_rooms', false);
  const useSlots = useSetting<string>('schedule_type', 'single_class') === 'batches';
  const planning = useRooms || useSlots;
  const [schedOpen, setSchedOpen] = useState(false);
  const [moving, setMoving] = useState<{ id: string; date: string; start_time: string; end_time: string } | null>(null);
  const today = isoDate();

  return (
    <Screen refreshing={cls.loading} onRefresh={cls.reload} testID="class-detail">
      <Stack.Screen options={{ headerShown: true, title: cls.data ? `${levelLabel(t, cls.data.level)} · ${cls.data.name}` : t('classes.details') }} />
      <AsyncView state={cls}>
        {(c) => (
          <Card mode="outlined">
            <Card.Title
              title={`${levelLabel(t, c.level)} · ${c.name}`}
              subtitle={`${c.teacher?.full_name ?? '–'} · ${c.room ?? ''} · ${formatSchedule(c.schedule)}`}
            />
            <Card.Content>
              <Text>
                {formatDate(c.start_date)} → {formatDate(c.end_date)}
              </Text>
            </Card.Content>
            <Card.Actions>
              {isStaff && canAllocate ? (
                <Button
                  icon="ticket-confirmation-outline"
                  testID="allocate-passes"
                  disabled={busy}
                  onPress={async () => {
                    setBusy(true);
                    setAllocMsg(null);
                    try {
                      const r = await allocatePasses(c.level_id, c.id);
                      setAllocMsg(t('materials.allocated', { count: r.allocated, skipped: r.skipped, amount: formatXAF(r.amount) }));
                    } catch (e) {
                      setAllocMsg(errorText(t, e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {t('materials.allocate')}
                </Button>
              ) : null}
              {isStaff || canTeach ? (
                <Button icon="message-text-outline" testID="message-class" onPress={() => setMsgOpen(true)}>
                  {t('notify.class_message')}
                </Button>
              ) : null}
              <Button icon="table" testID="open-gradebook" onPress={() => router.push(`/gradebook/${c.id}`)}>
                {t('gradebook.title')}
              </Button>
              {isStaff || canTeach ? (
                <Button icon="format-list-checks" testID="open-plan" onPress={() => router.push(`/plan/${c.id}`)}>
                  {t('planning.open_plan')}
                </Button>
              ) : null}
              {planning && isStaff ? (
                <Button icon="calendar-edit" testID="change-schedule" onPress={() => setSchedOpen(true)}>
                  {t('sched.change_title')}
                </Button>
              ) : null}
              {reportsOn && (isStaff || canTeach) ? (
                <Button icon="file-document-multiple-outline" testID="open-reports" onPress={() => router.push(`/reports/${c.id}`)}>
                  {t('reports.title')}
                </Button>
              ) : null}
            </Card.Actions>
            {allocMsg ? (
              <HelperText type="info" testID="allocate-result">
                {allocMsg}
              </HelperText>
            ) : null}
          </Card>
        )}
      </AsyncView>
      {id && useTutors && (isStaff || canTeach) ? <TutorsSection classId={id} canAssign={isStaff} onChanged={() => void sessions.reload()} /> : null}
      {id && useReps && (isStaff || role === 'teacher') ? <ClassRepsSection classId={id} /> : null}
      {id && assessOn && (isStaff || canTeach || role === 'tutor') ? <AssessmentsSection classId={id} canManage={isStaff || canTeach} /> : null}
      <SegmentedButtons
        value={view}
        onValueChange={(v) => setView(v as typeof view)}
        buttons={[
          { value: 'sessions', label: t('sessions.title'), testID: 'class-tab-sessions' },
          { value: 'students', label: t('classes.students'), testID: 'class-tab-students' },
          ...(homework ? [{ value: 'assignments', label: t('assignments.title'), testID: 'class-tab-assignments' }] : []),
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
                  description={`${s.kind === 'practice' ? `${t('tutor.practice')} · ` : ''}${s.topic ?? ''} · ${t('teacher.marked', { count: s.attendance?.[0]?.count ?? 0 })}`}
                  left={(p) => (
                    <List.Icon
                      {...p}
                      icon={s.kind === 'practice' ? 'account-voice' : s.date === today ? 'calendar-star' : s.date < today ? 'calendar-check' : 'calendar'}
                    />
                  )}
                  onPress={
                    s.kind === 'practice' && (isStaff || canTeach)
                      ? () => router.push(`/practice/${s.id}`)
                      : canTeach && s.date <= today
                        ? () => router.push(`/attendance/${s.id}`)
                        : () => undefined
                  }
                  right={() =>
                    canTeach && s.date <= today ? (
                      <Button
                        compact
                        mode={s.date === today ? 'contained' : 'text'}
                        onPress={() => router.push(s.kind === 'practice' ? `/practice/${s.id}` : `/attendance/${s.id}`)}
                      >
                        {t('attendance.title')}
                      </Button>
                    ) : planning && (isStaff || canTeach) && s.date > today && s.status === 'scheduled' ? (
                      <IconButton icon="calendar-arrow-right" testID={`move-session-${s.id}`} onPress={() => setMoving(s)} />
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
                <Button
                  icon="certificate-outline"
                  mode="outlined"
                  style={{ alignSelf: 'flex-start' }}
                  testID="class-certificates"
                  onPress={() => router.push({ pathname: '/certificates', params: { classId: id, className: cls.data?.name ?? '' } })}
                >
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
      {view === 'assignments' && homework ? (
        <AsyncView state={assignments}>
          {(rows) => (
            <>
              {canTeach ? (
                <Row>
                  <Button testID="assignment-new" mode="contained" icon="plus" onPress={() => router.push(`/assignment/new?classId=${id}`)}>
                    {t('assignments.new')}
                  </Button>
                  {textbooksOn ? (
                    <Button
                      testID="book-homework-new"
                      mode="outlined"
                      icon="book-open-page-variant"
                      onPress={() => router.push(`/book-homework/new?classId=${id}`)}
                    >
                      {t('textbooks.homework_new')}
                    </Button>
                  ) : null}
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
                  left={(p) => (
                    <List.Icon
                      {...p}
                      icon={
                        a.type === 'audio'
                          ? 'microphone'
                          : a.type === 'photo'
                            ? 'camera'
                            : a.type === 'exercise'
                              ? 'check-decagram'
                              : a.type === 'book'
                                ? 'book-open-page-variant'
                                : 'text-box-outline'
                      }
                    />
                  )}
                  onPress={() => router.push(`/assignment/${a.id}`)}
                />
              ))}
            </>
          )}
        </AsyncView>
      ) : null}
      {cls.data && planning && isStaff ? (
        <ClassScheduleDialog
          key={`${cls.data.room_id}:${cls.data.time_slot_id}:${cls.data.teacher_id}`}
          cls={cls.data}
          visible={schedOpen}
          useRooms={useRooms}
          useSlots={useSlots}
          onDismiss={() => setSchedOpen(false)}
          onSaved={() => {
            setSchedOpen(false);
            void cls.reload();
            void sessions.reload();
          }}
        />
      ) : null}
      {cls.data && planning ? (
        <MoveSessionDialog
          session={moving}
          centreId={cls.data.centre_id}
          useRooms={useRooms}
          onDismiss={() => setMoving(null)}
          onSaved={() => {
            setMoving(null);
            void sessions.reload();
          }}
        />
      ) : null}
      {id ? <MessageClassDialog classId={id} visible={msgOpen} parents={parentsOn} onDismiss={() => setMsgOpen(false)} /> : null}
    </Screen>
  );
}
