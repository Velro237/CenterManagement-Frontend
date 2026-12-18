import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { List, Text } from 'react-native-paper';

import { tutorClass } from '@/api/tutors';
import { AsyncView, Screen, SectionTitle } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Course view for a tutor: students, assignment results, weak topics (no finance). */
export default function TutorClassScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => tutorClass(id), [id], !!id);
  return (
    <Screen testID="tutor-class" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: state.data?.class.name ?? '' }} />
      <AsyncView state={state}>
        {(d) => (
          <>
            {d.weak_topics.length || d.weak_modules.length ? (
              <>
                <SectionTitle>{t('tutor.weak_topics')}</SectionTitle>
                <Text testID="tutor-weak">
                  {[...d.weak_modules.map((m) => `${t(`exams.module.${m.module}`, { defaultValue: m.module })} (${m.average_pct} %)`), ...d.weak_topics.map((w) => `${w.topic} (${w.wrong}×)`)].join(' · ')}
                </Text>
              </>
            ) : null}
            <SectionTitle>{t('tutor.assignments')}</SectionTitle>
            {d.assignments.map((a) => (
              <List.Item
                key={a.id}
                title={a.title}
                description={[a.due_at ? formatDate(a.due_at) : null, t('tutor.handed_in', { count: a.done }), a.average_pct != null ? `Ø ${a.average_pct} %` : null].filter(Boolean).join(' · ')}
                left={(p) => <List.Icon {...p} icon="clipboard-text-outline" />}
              />
            ))}
            <SectionTitle>{t('tutor.students_title')}</SectionTitle>
            {d.students.map((s) => (
              <List.Item
                key={s.student_id}
                testID={`tutor-student-${s.student_id}`}
                title={s.full_name}
                description={[
                  s.attendance_rate != null ? `${t('tutor.presence')} ${s.attendance_rate} %` : null,
                  s.grade_avg_pct != null ? `Ø ${s.grade_avg_pct} %` : null,
                  `${s.submissions_done}/${s.submissions_total}`,
                  s.low_modules.length ? s.low_modules.join(', ') : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                left={(p) => <List.Icon {...p} icon={s.struggling ? 'alert-circle-outline' : 'account'} color={s.struggling ? '#C62828' : undefined} />}
              />
            ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
