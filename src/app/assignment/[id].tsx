import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { TFunction } from 'i18next';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, HelperText, List, Text, TextInput } from 'react-native-paper';

import {
  assignmentOverview,
  type AssignmentOverview,
  confirmAutoScores,
  filterStudents,
  gradeInClass,
  inClassRows,
  type OverviewFilter as Filter,
  type OverviewStudent,
  STATE_COLORS,
  type SubmissionState,
} from '@/api/assignments';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { StudentAssignment } from '@/features/student/StudentAssignment';
import { BookHomeworkView } from '@/features/textbooks/BookHomeworkView';
import { getAssignment } from '@/api/teacher';
import { formatDateTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

function describe(t: TFunction, s: OverviewStudent, max: number): string {
  const parts: string[] = [t(`assignments.state.${s.state}`)];
  if (s.score != null) parts.push(`${s.score}/${max}`);
  else if (s.ai_score != null) parts.push(`${t('grading.ai_score')} ${s.ai_score}`);
  if (s.teacher_score == null && s.auto_score != null) parts.push(t('assignments.auto'));
  if (s.in_class) parts.push(t('assignments.in_class'));
  if (s.submitted_at) parts.push(formatDateTime(s.submitted_at));
  return parts.join(' · ');
}

function TeacherView({ id }: { id: string }) {
  const { t } = useTranslation();
  const ov = useAsync(() => assignmentOverview(id), [id], !!id);
  const [filter, setFilter] = useState<Filter>('all');
  const [quick, setQuick] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const saveQuick = async (d: AssignmentOverview) => {
    const rows = inClassRows(values, d.assignment.max_score);
    if (!rows) {
      setError(t('assignments.score_range', { max: d.assignment.max_score }));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const n = await gradeInClass(id, rows);
      setMsg(t('assignments.graded_n', { count: n }));
      setValues({});
      setQuick(false);
      await ov.reload();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen refreshing={ov.loading} onRefresh={ov.reload} testID="assignment-detail">
      <Stack.Screen
        options={{
          headerShown: true,
          title: ov.data?.assignment.title ?? t('assignments.title'),
        }}
      />
      <AsyncView state={ov}>
        {(d) => {
          const a = d.assignment;
          const autoPending = d.students.filter((s) => s.state === 'auto_graded').length;
          return (
            <>
              <Card mode="outlined">
                <Card.Title
                  title={a.title}
                  subtitle={`${a.class_name}${a.due_at ? ` · ${t('assignments.due_short')} ${formatDateTime(a.due_at)}` : ''} · /${a.max_score}`}
                  subtitleNumberOfLines={2}
                />
                <Card.Content style={styles.gap}>
                  {a.instructions ? <Text>{a.instructions}</Text> : null}
                  <Row>
                    <StatusChip
                      label={t(`assignments.kind.${a.type}`, {
                        defaultValue: a.type,
                      })}
                      color="#1565C0"
                    />
                    {a.closed ? <StatusChip label={t(a.late_policy === 'block' ? 'assignments.closed' : 'assignments.deadline_passed')} color="#6B7280" /> : null}
                    {a.late_policy === 'block' ? <StatusChip label={t('assignments.late_blocked')} color="#C62828" /> : null}
                    {a.item_title ? <StatusChip label={a.item_title} color="#0F766E" /> : null}
                  </Row>
                </Card.Content>
              </Card>
              <StatGrid>
                <StatCard
                  testID="ov-handed-in"
                  icon="inbox-arrow-down"
                  label={t('assignments.handed_in')}
                  value={`${d.counts.handed_in}/${d.counts.students}`}
                />
                <StatCard
                  testID="ov-missing"
                  icon="account-alert"
                  tone={d.counts.missing > 0 ? 'bad' : 'good'}
                  label={a.closed ? t('assignments.missing') : t('assignments.not_yet')}
                  value={a.closed ? d.counts.missing : d.counts.open}
                />
                <StatCard
                  testID="ov-late"
                  icon="clock-alert-outline"
                  tone={d.counts.late > 0 ? 'warn' : 'good'}
                  label={t('assignments.late')}
                  value={d.counts.late}
                />
                <StatCard testID="ov-avg" icon="chart-line" label={t('assignments.avg')} value={d.counts.avg_pct != null ? `${d.counts.avg_pct} %` : '–'} />
              </StatGrid>
              {msg ? (
                <HelperText type="info" testID="ov-msg">
                  {msg}
                </HelperText>
              ) : null}
              <Row>
                <Button mode={quick ? 'contained' : 'outlined'} icon="school" onPress={() => setQuick((q) => !q)} testID="quick-grade-toggle">
                  {t('assignments.grade_in_class')}
                </Button>
                {a.type === 'book' ? <BookHomeworkView id={id} embedded /> : null}
                {autoPending > 0 ? (
                  <Button
                    mode="contained-tonal"
                    icon="check-all"
                    testID="confirm-auto"
                    onPress={async () => {
                      const n = await confirmAutoScores(id);
                      setMsg(t('assignments.graded_n', { count: n }));
                      await ov.reload();
                    }}
                  >
                    {t('assignments.confirm_auto', { count: autoPending })}
                  </Button>
                ) : null}
              </Row>
              {quick ? (
                <>
                  <SectionTitle>{t('assignments.grade_in_class')}</SectionTitle>
                  <Text variant="bodySmall">{t('assignments.grade_in_class_hint', { max: a.max_score })}</Text>
                  {d.students.map((s) => (
                    <View key={s.student_id} style={styles.quickRow}>
                      <Text style={styles.flex} numberOfLines={1}>
                        {s.full_name}
                      </Text>
                      <Text variant="bodySmall" style={styles.hint}>
                        {s.score != null ? `${s.score}` : t(`assignments.state.${s.state}`)}
                      </Text>
                      <TextInput
                        mode="outlined"
                        dense
                        style={styles.score}
                        keyboardType="decimal-pad"
                        placeholder={`/${a.max_score}`}
                        value={values[s.student_id] ?? ''}
                        onChangeText={(v) =>
                          setValues((x) => ({
                            ...x,
                            [s.student_id]: v.replace(/[^\d.,]/g, ''),
                          }))
                        }
                        testID={`quick-score-${s.student_id}`}
                      />
                    </View>
                  ))}
                  {error ? <HelperText type="error">{error}</HelperText> : null}
                  <Button mode="contained" icon="content-save" loading={busy} disabled={busy} onPress={() => saveQuick(d)} testID="quick-grade-save">
                    {t('assignments.save_grades')}
                  </Button>
                </>
              ) : (
                <>
                  <Row>
                    {(['all', 'missing', 'to_grade', 'late'] as Filter[]).map((f) => (
                      <Chip key={f} selected={filter === f} onPress={() => setFilter(f)} testID={`ov-filter-${f}`} compact>
                        {t(`assignments.filter.${f}`)}
                      </Chip>
                    ))}
                  </Row>
                  {filterStudents(d.students, filter).map((s) => (
                    <List.Item
                      key={s.student_id}
                      testID={`ov-row-${s.student_id}`}
                      title={s.full_name}
                      description={describe(t, s, a.max_score)}
                      left={(p) => (
                        <List.Icon
                          {...p}
                          color={STATE_COLORS[s.state as SubmissionState]}
                          icon={
                            s.state === 'missing' ? 'alert-circle' : s.score != null ? 'check-circle' : s.submission_id ? 'inbox-arrow-down' : 'clock-outline'
                          }
                        />
                      )}
                      right={() => (s.late ? <StatusChip label={t('assignments.late_one')} color="#B45309" /> : null)}
                      onPress={
                        s.submission_id && (s.has_text || s.files > 0 || s.has_audio || s.auto_score != null)
                          ? () => router.push(`/submission/${s.submission_id}`)
                          : undefined
                      }
                    />
                  ))}
                </>
              )}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}

export default function AssignmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role } = useActive();
  if (role === 'student') return <StudentAssignmentSwitch id={id} />;
  return <TeacherView id={id} />;
}

/** Book homework has its own answer sheet; every other type keeps the usual hand-in screen. */
function StudentAssignmentSwitch({ id }: { id: string }) {
  const a = useAsync(() => getAssignment(id), [id], !!id);
  if (!a.data) return <Screen refreshing={a.loading}>{null}</Screen>;
  return a.data.type === 'book' ? <BookHomeworkView id={id} /> : <StudentAssignment id={id} />;
}

const styles = StyleSheet.create({
  gap: { gap: 8 },
  quickRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  hint: { width: 90, textAlign: 'right' },
  score: { width: 90 },
});
