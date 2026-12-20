import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Dialog, HelperText, List, Portal, Text, TextInput } from 'react-native-paper';

import { attendanceTone, childOverview, requestMeeting } from '@/api/parents';
import { useSetting } from '@/auth/AuthProvider';
import { AsyncView, Screen, SectionTitle, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { MyReportsCard } from '@/features/reports/MyReportsCard';
import { NextIntakeCard } from '@/features/intakes/NextIntakeCard';
import { MyScheduleCard } from '@/features/planning/MyScheduleCard';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Child overview for a parent (read-only, plus "request a meeting"). */
export default function ChildScreen() {
  const { t } = useTranslation();
  const { centre, id } = useLocalSearchParams<{ centre: string; id: string }>();
  const state = useAsync(() => childOverview(centre, id), [centre, id], !!centre && !!id);
  const onlinePay = useSetting<boolean>('online_payments', false);
  const [meetingFor, setMeetingFor] = useState<string | null | undefined>(undefined);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await requestMeeting(centre, id, note.trim() || null, meetingFor ?? null);
      setMeetingFor(undefined);
      setNote('');
      setSent(true);
      await state.reload();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="child-overview">
      <Stack.Screen options={{ headerShown: true, title: state.data?.student.full_name ?? t('parents.child') }} />
      <AsyncView state={state}>
        {(d) => (
          <>
            <Text variant="titleMedium">{d.student.full_name}</Text>
            <Text>{[d.centre.name, ...d.classes.map((c) => `${c.name}${c.teacher ? ` (${c.teacher})` : ''}`)].join(' · ')}</Text>
            <MyReportsCard centreId={centre} studentId={id} />
            <MyScheduleCard centreId={centre} studentId={id} />
            <NextIntakeCard centreId={centre} studentId={id} />

            {d.alerts.map((a) => (
              <Card key={a.id} mode="outlined" testID={`child-alert-${a.id}`} style={{ marginTop: 8, borderColor: '#C62828' }}>
                <Card.Title
                  title={t('parents.alert_title', { count: a.absences, days: a.window_days })}
                  subtitle={formatDate(a.created_at)}
                  left={(p) => <List.Icon {...p} icon="alert-circle-outline" color="#C62828" />}
                />
                <Card.Actions>
                  {a.status === 'meeting_requested' ? (
                    <StatusChip label={t('parents.meeting_requested')} color="#F9A825" />
                  ) : (
                    <Button mode="contained" testID={`request-meeting-${a.id}`} onPress={() => setMeetingFor(a.id)}>
                      {t('parents.request_meeting')}
                    </Button>
                  )}
                </Card.Actions>
              </Card>
            ))}
            {sent ? <HelperText type="info" testID="meeting-sent">{t('parents.meeting_sent')}</HelperText> : null}

            <StatGrid>
              <StatCard
                testID="child-attendance"
                icon="calendar-check"
                label={t('parents.attendance', { days: d.attendance.window_days })}
                value={d.attendance.rate == null ? '–' : `${d.attendance.rate} %`}
                tone={attendanceTone(d.attendance.rate)}
              />
              <StatCard icon="calendar-remove" label={t('parents.absences')} value={d.attendance.absences} tone={d.attendance.absences > 0 ? 'warn' : undefined} />
              {d.finance ? (
                <StatCard
                  testID="child-balance"
                  icon="cash"
                  label={t('students.balance')}
                  value={formatXAF(d.finance.balance)}
                  tone={d.finance.overdue_amount > 0 ? 'bad' : undefined}
                />
              ) : null}
            </StatGrid>
            {onlinePay && d.finance && d.finance.balance > 0 ? (
              <Button
                icon="cellphone-check"
                mode="contained-tonal"
                onPress={() => router.push({ pathname: '/pay-fees', params: { studentId: id, centreId: centre } })}
                testID="child-pay-fees"
              >
                {t('payfees.cta', { amount: formatXAF(d.finance.balance) })}
              </Button>
            ) : null}
            {d.finance?.next_due ? (
              <Text testID="child-next-due">
                {t(d.finance.next_due.due_date && d.finance.next_due.due_date < new Date().toISOString().slice(0, 10) ? 'parents.overdue_due' : 'parents.next_due', { label: d.finance.next_due.label ?? '', amount: formatXAF(d.finance.next_due.balance), date: formatDate(d.finance.next_due.due_date) })}
              </Text>
            ) : null}

            {d.attendance.last_absences.length ? (
              <>
                <SectionTitle>{t('parents.last_absences')}</SectionTitle>
                {d.attendance.last_absences.map((a, i) => (
                  <List.Item key={i} title={formatDate(a.date)} description={`${a.class} · ${t(`attendance.${a.status}`)}`} left={(p) => <List.Icon {...p} icon="calendar-remove" />} />
                ))}
              </>
            ) : null}

            <SectionTitle>{t('parents.results')}</SectionTitle>
            {d.grades.length === 0 && d.exam_results.length === 0 && d.assignments.length === 0 ? <Text>{t('parents.no_results')}</Text> : null}
            {d.exam_results.map((r, i) => (
              <List.Item
                key={`e${i}`}
                title={`${r.provider ?? t('parents.centre_exam')} ${r.level} · ${r.total}/${r.max_total}`}
                description={formatDate(r.date)}
                left={(p) => <List.Icon {...p} icon={r.passed ? 'check-decagram' : 'file-certificate-outline'} />}
              />
            ))}
            {d.grades.map((g, i) => (
              <List.Item key={`g${i}`} title={`${g.assessment} · ${g.score}/${g.max_score}`} description={`${g.class} · ${formatDate(g.date)}`} left={(p) => <List.Icon {...p} icon="clipboard-check-outline" />} />
            ))}
            {d.assignments.map((a, i) => (
              <List.Item
                key={`a${i}`}
                title={a.title}
                description={[a.due_at ? formatDate(a.due_at) : null, a.score != null ? `${a.score}/${a.max_score}` : a.status ? t('parents.submitted') : t('parents.not_submitted')].filter(Boolean).join(' · ')}
                left={(p) => <List.Icon {...p} icon="clipboard-text-outline" />}
              />
            ))}

            {d.upcoming_exams.length ? (
              <>
                <SectionTitle>{t('parents.upcoming_exams')}</SectionTitle>
                {d.upcoming_exams.map((e, i) => (
                  <List.Item key={i} title={e.title} description={formatDate(e.date)} left={(p) => <List.Icon {...p} icon="flag-checkered" />} />
                ))}
              </>
            ) : null}
            {d.certificates.length ? (
              <>
                <SectionTitle>{t('parents.reports')}</SectionTitle>
                {d.certificates.map((c) => (
                  <List.Item key={c.number} title={`${c.level} · ${c.number}`} description={formatDate(c.issued_at)} left={(p) => <List.Icon {...p} icon="certificate-outline" />} />
                ))}
              </>
            ) : null}

            <Button style={{ marginTop: 12 }} icon="account-voice" testID="request-meeting" onPress={() => setMeetingFor(null)}>
              {t('parents.request_meeting')}
            </Button>
          </>
        )}
      </AsyncView>
      <Portal>
        <Dialog visible={meetingFor !== undefined} onDismiss={() => setMeetingFor(undefined)}>
          <Dialog.Title>{t('parents.request_meeting')}</Dialog.Title>
          <Dialog.Content>
            <Text>{t('parents.meeting_hint')}</Text>
            <TextInput testID="meeting-note" label={t('parents.meeting_note')} value={note} onChangeText={setNote} multiline maxLength={500} />
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setMeetingFor(undefined)}>{t('common.cancel')}</Button>
            <Button testID="meeting-submit" loading={busy} disabled={busy} onPress={submit}>
              {t('parents.send')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Screen>
  );
}
