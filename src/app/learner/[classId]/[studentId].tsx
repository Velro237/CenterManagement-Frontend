import { router, Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, List, ProgressBar, Text } from 'react-native-paper';

import { learnerStats, MODULES } from '@/api/teaching';
import { AsyncView, Hero, ListCard, Panel, Screen, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { enrolmentPhase } from '@/lib/filters';
import { useAsync } from '@/lib/useAsync';

const tone = (v: number | null | undefined, min: number) => (v == null ? undefined : v >= min ? 'good' : v >= min - 10 ? 'warn' : 'bad');

/** Teacher / tutor / staff: one student of one course — attendance, the four modules against the pass rule, homework, grades, reports. */
export default function LearnerScreen() {
  const { t } = useTranslation();
  const { classId, studentId } = useLocalSearchParams<{ classId: string; studentId: string }>();
  const state = useAsync(() => learnerStats(classId, studentId), [classId, studentId], !!classId && !!studentId);
  return (
    <Screen testID="learner-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: state.data?.student.full_name ?? t('learner.title') }} />
      <AsyncView state={state}>
        {(d) => {
          const p = d.pass;
          const min = p.module_min ?? 0;
          return (
            <>
              <Hero
                title={d.student.full_name}
                subtitle={[d.class.name, t(`students.enrolment_status.${enrolmentPhase(d.enrolment.status, d.class.start_date, d.class.end_date)}`)].join(' · ')}
                name={d.student.full_name}
              />
              <View testID="learner-pass" style={{ padding: 12, borderRadius: 12, backgroundColor: p.ok ? '#E8F5E9' : p.no_grades ? '#F3F4F6' : '#FDECEA' }}>
                <Text variant="titleMedium">
                  {p.no_grades ? t('learner.no_grades') : p.ok ? t('learner.on_track') : t('learner.not_yet')}
                </Text>
                <Text variant="bodySmall">{t('pass.rule_hint', { mark: p.pass_mark, min: p.module_min ?? '–' })}</Text>
              </View>
              <StatGrid>
                <StatCard
                  icon="percent"
                  label={t('learner.total')}
                  value={p.total_pct != null ? `${Math.round(p.total_pct)} %` : '–'}
                  tone={tone(p.total_pct, p.pass_mark)}
                  testID="learner-total"
                />
                <StatCard
                  icon="account-check"
                  label={t('learner.attendance')}
                  value={d.attendance.pct != null ? `${Math.round(d.attendance.pct)} %` : '–'}
                  tone={tone(d.attendance.pct, 75)}
                  testID="learner-attendance"
                />
                <StatCard
                  icon="clipboard-text-outline"
                  label={t('learner.homework')}
                  value={`${d.homework.done}/${d.homework.due}`}
                  tone={d.homework.missing > 0 ? 'warn' : 'good'}
                  testID="learner-homework"
                />
              </StatGrid>
              <SectionTitle>{t('learner.modules')}</SectionTitle>
              <Panel testID="learner-modules">
                {MODULES.map((m) => {
                  const v = p.modules?.[m];
                  const bad = p.failing?.includes(m) || p.missing?.includes(m);
                  return (
                    <View key={m} style={{ gap: 4, marginBottom: 8 }} testID={`learner-module-${m}`}>
                      <Text style={bad ? { color: '#B3261E', fontWeight: '600' } : undefined}>
                        {`${t(`certs.skill_${m}`)} : ${v != null ? `${Math.round(v)} %` : t('pass.missing')}`}
                      </Text>
                      <ProgressBar progress={v != null ? Math.min(1, v / 100) : 0} color={bad ? '#B3261E' : '#0F9D58'} />
                    </View>
                  );
                })}
                {min ? <Text variant="bodySmall">{t('learner.module_min', { min })}</Text> : null}
              </Panel>
              <SectionTitle>{t('learner.attendance_detail')}</SectionTitle>
              <Text testID="learner-attendance-line">
                {t('learner.attendance_line', {
                  present: d.attendance.present,
                  late: d.attendance.late,
                  absent: d.attendance.absent,
                  excused: d.attendance.excused,
                  total: d.attendance.total,
                })}
              </Text>
              {d.homework.missing > 0 ? <Text>{t('learner.homework_missing', { count: d.homework.missing })}</Text> : null}
              {d.grades.length ? (
                <ListCard title={t('learner.grades')}>
                  {d.grades.slice(0, 15).map((g, i) => (
                    <List.Item
                      key={i}
                      title={`${g.assessment}${g.module ? ` · ${t(`certs.skill_${g.module}`, { defaultValue: g.module })}` : ''}`}
                      description={formatDate(g.date)}
                      right={() => <Text style={{ alignSelf: 'center' }}>{`${g.score}/${g.max_score}`}</Text>}
                    />
                  ))}
                </ListCard>
              ) : null}
              {d.reports.length ? (
                <ListCard title={t('reports.title')}>
                  {d.reports.map((r) => (
                    <List.Item
                      key={r.id}
                      title={r.period_label}
                      description={r.teacher_comment ?? t('learner.no_comment')}
                      descriptionNumberOfLines={2}
                      onPress={() => router.push(`/reports/${d.class.id}`)}
                    />
                  ))}
                </ListCard>
              ) : null}
              {d.can_open_profile ? (
                <Button mode="outlined" icon="account-details" testID="learner-profile" onPress={() => router.push(`/student/${d.student.id}`)}>
                  {t('learner.full_profile')}
                </Button>
              ) : null}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}
