import { router, Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, List, Text } from 'react-native-paper';

import { getAssignment, listSubmissions } from '@/api/teacher';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen, SectionTitle } from '@/components/ui';
import { StudentAssignment } from '@/features/student/StudentAssignment';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

export default function AssignmentScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role } = useActive();
  const a = useAsync(() => getAssignment(id), [id], !!id);
  const subs = useAsync(() => listSubmissions(id), [id], !!id && role !== 'student');
  if (role === 'student') return <StudentAssignment id={id} />;
  return (
    <Screen refreshing={subs.loading} onRefresh={subs.reload} testID="assignment-detail">
      <Stack.Screen options={{ headerShown: true, title: a.data?.title ?? t('assignments.title') }} />
      <AsyncView state={a}>
        {(x) => (
          <Card mode="outlined">
            <Card.Title title={x.title} subtitle={`${x.class?.name ?? ''} · ${x.due_at ? formatDate(x.due_at) : ''} · /${x.max_score}`} />
            {x.instructions ? (
              <Card.Content>
                <Text>{x.instructions}</Text>
              </Card.Content>
            ) : null}
          </Card>
        )}
      </AsyncView>
      <SectionTitle>{t('grading.title')}</SectionTitle>
      <AsyncView state={subs}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={t('assignments.submissions', { count: 0 })} />
          ) : (
            <>
              {rows.map((s) => (
                <List.Item
                  key={s.id}
                  testID={`submission-row-${s.id}`}
                  title={s.student?.full_name ?? ''}
                  description={`${t(`grading.status.${s.status}`)}${s.teacher_score != null ? ` · ${s.teacher_score}/${a.data?.max_score ?? ''}` : s.ai_score != null ? ` · IA ${s.ai_score}` : ''}`}
                  left={(p) => <List.Icon {...p} icon={s.status === 'graded' ? 'check-circle' : 'clock-outline'} />}
                  onPress={() => router.push(`/submission/${s.id}`)}
                />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
