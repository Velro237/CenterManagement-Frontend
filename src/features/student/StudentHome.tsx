import { router, useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, List, Text } from 'react-native-paper';

import { STATE_COLORS, type SubmissionState } from '@/api/assignments';
import { formatSchedule } from '@/api/classes';
import { getStudentHome, type StudentHomeData } from '@/api/student';
import { useActive, useAuth, useModule } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen, SectionTitle, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { formatDate, formatDateTime, formatTime, formatXAF } from '@/lib/format';
import { useAsync, useReloadOnFocus } from '@/lib/useAsync';
import { MyCasesCard } from '@/features/cases/MyCasesCard';
import { TargetExamCard } from '@/features/exams/TargetExamCard';
import { getGamification } from '@/api/polish';
import { getReadiness } from '@/api/practice';
import { GamificationCard } from '@/features/polish/GamificationCard';
import { ReadinessCard } from '@/features/practice/ReadinessCard';
import { RepSessionsCard } from '@/features/classReps/RepSessionsCard';
import { MyScheduleCard } from '@/features/planning/MyScheduleCard';
import { MyAssessmentsCard } from '@/features/assessments/MyAssessmentsCard';
import { MyReportsCard } from '@/features/reports/MyReportsCard';

export function PassCard({ data }: { data: StudentHomeData }) {
  const { t } = useTranslation();
  const { membership } = useActive();
  const studentApp = useModule('student_app');
  const materials = useModule('materials_pack');
  const wholesale = membership?.materials_model === 'centre_wholesale';
  if (!studentApp || !materials) return null;
  // first enrolment for which the app has content (German classes today)
  const enr = data.enrolments.find((e) => e.has_app_content !== false && e.level);
  if (!enr) return null;
  const pass = data.passes.find((p) => p.level_id === enr.level_id && p.status === 'active');
  return (
    <Card mode="contained" testID="pass-card">
      <Card.Title
        title={t('pass.title', { level: enr.level_label ?? enr.level })}
        subtitle={pass ? t('pass.active_until', { date: formatDate(pass.expires_at) }) : t('pass.pitch')}
      />
      <Card.Actions>
        {pass ? (
          <StatusChip label={t('pass.active')} color="#0F9D58" />
        ) : wholesale ? (
          <Text testID="pass-by-centre">{t('pass.by_centre')}</Text>
        ) : (
          <Button mode="contained" icon="lock-open-variant" testID="pass-buy" onPress={() => router.push(`/pass/${enr.level_id}`)}>
            {t('pass.activate_for', { price: formatXAF(enr.price_app_pass) })}
          </Button>
        )}
      </Card.Actions>
    </Card>
  );
}

export function StudentHome() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const { centreId, membership } = useActive();
  const casesOn = useModule('contracts');
  const home = useAsync(() => getStudentHome(centreId!), [centreId], !!centreId);
  useReloadOnFocus(home.reload, useFocusEffect);
  const level = home.data?.target_exam?.level ?? home.data?.enrolments[0]?.level ?? null;
  // exam sessions are German (Goethe/ÖSD); otherwise the first class's language
  const language = home.data?.target_exam?.level ? 'de' : (home.data?.enrolments[0]?.language ?? 'de');
  const readiness = useAsync(() => getReadiness(level!, undefined, language), [level, language], !!level);
  useReloadOnFocus(readiness.reload, useFocusEffect);
  const gami = useAsync(() => getGamification(), []);
  useReloadOnFocus(gami.reload, useFocusEffect);

  return (
    <Screen testID="student-home" refreshing={home.loading} onRefresh={home.reload}>
      <Text variant="headlineSmall" testID="home-name">
        {t('student.hello', { name: profile?.full_name ?? '' })}
      </Text>
      {home.data?.unread_notifications ? (
        <Button icon="bell-ring" mode="text" onPress={() => router.push('/notifications')} testID="home-notifications" style={{ alignSelf: 'flex-start' }}>
          {t('notif.unread', { count: home.data.unread_notifications })}
        </Button>
      ) : null}
      <Text testID="home-role">
        {t('roles.student')}
        {membership?.centre_name ? ` · ${membership.centre_name}` : ''}
      </Text>
      <RepSessionsCard />
      {centreId ? <MyScheduleCard centreId={centreId} /> : null}
      <MyAssessmentsCard />
      {centreId ? <MyReportsCard centreId={centreId} /> : null}
      <AsyncView state={home}>
        {(d) => (
          <>
            {d.enrolments.length === 0 ? (
              <EmptyState title={t('student.no_class')} hint={t('student.no_class_hint')} />
            ) : (
              d.enrolments.map((e) => (
                <Card key={e.id} mode="outlined" testID="student-class-card">
                  <Card.Title title={`${e.level} · ${e.name}`} subtitle={`${e.teacher ?? ''} · ${e.room ?? ''}`} />
                  <Card.Content>
                    <Text>{formatSchedule(e.schedule)}</Text>
                    <Text variant="bodySmall">
                      {formatDate(e.start_date)} → {formatDate(e.end_date)}
                    </Text>
                  </Card.Content>
                </Card>
              ))
            )}
            {gami.data ? <GamificationCard g={gami.data} classId={d.enrolments[0]?.class_id ?? null} /> : null}
            {casesOn ? <MyCasesCard /> : null}
            <PassCard data={d} />
            {readiness.data ? <ReadinessCard r={readiness.data} /> : null}
            {d.target_exam ? (
              <TargetExamCard target={d.target_exam} />
            ) : (
              <Button icon="flag-outline" mode="outlined" onPress={() => router.push('/exams')} testID="home-choose-target" style={{ alignSelf: 'flex-start' }}>
                {t('exams.target.choose')}
              </Button>
            )}
            <StatGrid>
              <StatCard
                testID="stat-balance"
                icon="cash"
                label={t('student.balance')}
                value={formatXAF(d.balance?.balance ?? 0)}
                tone={(d.balance?.overdue_amount ?? 0) > 0 ? 'bad' : (d.balance?.balance ?? 0) > 0 ? 'warn' : 'good'}
              />
              <StatCard
                testID="stat-attendance"
                icon="calendar-check"
                label={t('student.attendance')}
                value={d.attendance.rate != null ? `${d.attendance.rate} %` : '–'}
              />
              <StatCard
                testID="stat-todo"
                icon="clipboard-text"
                label={t('student.todo')}
                value={d.assignments.filter((a) => (a.state ?? (a.submission_status ? 'submitted' : 'open')) === 'open').length}
              />
            </StatGrid>

            <SectionTitle>{t('student.timetable')}</SectionTitle>
            {d.next_sessions.length === 0 ? <List.Item title={t('student.no_sessions')} /> : null}
            {d.next_sessions.map((s) => (
              <List.Item
                key={s.id}
                testID="next-session"
                title={`${formatDate(s.date)} · ${formatTime(s.start_time)}–${formatTime(s.end_time)}`}
                description={`${s.class_name}${s.room ? ` · ${s.room}` : ''}${s.topic ? ` · ${s.topic}` : ''}`}
                left={(p) => <List.Icon {...p} icon="calendar-clock" />}
                onPress={() => undefined}
              />
            ))}

            <SectionTitle>{t('assignments.title')}</SectionTitle>
            {d.assignments.length === 0 ? <List.Item title={t('student.no_assignments')} /> : null}
            {d.assignments.map((a) => {
              const state: SubmissionState = a.state ?? (a.submission_status as SubmissionState | null) ?? 'open';
              return (
                <List.Item
                  key={a.id}
                  testID={`student-assignment-row-${a.id}`}
                  title={a.title}
                  description={`${a.due_at ? `${t('student.due')} ${formatDateTime(a.due_at)}` : ''}${a.score != null ? ` · ${a.score}/${a.max_score}` : ''}${a.late ? ` · ${t('assignments.late_one')}` : ''}`}
                  left={(p) => (
                    <List.Icon
                      {...p}
                      color={STATE_COLORS[state]}
                      icon={state === 'missing' ? 'alert-circle' : a.score != null ? 'check-circle' : state === 'open' ? 'clipboard-text-outline' : 'upload'}
                    />
                  )}
                  right={() => <StatusChip label={t(`assignments.state.${state}`)} color={STATE_COLORS[state]} />}
                  onPress={() => router.push(`/assignment/${a.id}`)}
                />
              );
            })}

            <SectionTitle>{t('student.grades')}</SectionTitle>
            {d.grades.length === 0 ? <List.Item title={t('student.no_grades')} /> : null}
            {d.grades.map((g, i) => (
              <List.Item
                key={`${g.assessment}-${i}`}
                title={`${g.assessment}${g.module ? ` · ${t(`exams.module.${g.module}`, { defaultValue: g.module })}` : ''}`}
                description={formatDate(g.date)}
                right={() => <Text style={{ alignSelf: 'center' }}>{`${g.score}/${g.max_score}`}</Text>}
                onPress={() => undefined}
              />
            ))}

            <SectionTitle>{t('student.announcements')}</SectionTitle>
            {d.announcements.length === 0 ? <List.Item title={t('student.no_announcements')} /> : null}
            {d.announcements.map((a) => (
              <Card key={a.id} mode="outlined" testID="announcement">
                <Card.Title title={a.title} subtitle={formatDate(a.published_at)} />
                <Card.Content>
                  <Text>{a.body}</Text>
                </Card.Content>
              </Card>
            ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
