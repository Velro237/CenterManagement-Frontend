import { router, Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, List } from 'react-native-paper';

import { formatSchedule, getClass, listClassStudents } from '@/api/classes';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Screen, SectionTitle } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

export default function ClassDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role } = useActive();
  const cls = useAsync(() => getClass(id), [id], !!id);
  const students = useAsync(() => listClassStudents(id), [id], !!id);
  return (
    <Screen refreshing={cls.loading} onRefresh={() => void Promise.all([cls.reload(), students.reload()])}>
      <Stack.Screen options={{ headerShown: true, title: cls.data ? `${cls.data.level?.code ?? ''} · ${cls.data.name}` : t('classes.details') }} />
      <AsyncView state={cls}>
        {(c) => (
          <Card mode="outlined">
            <Card.Title title={`${c.level?.code ?? ''} · ${c.name}`} subtitle={`${c.teacher?.full_name ?? '–'} · ${c.room ?? ''}`} />
            <Card.Content>
              <List.Item title={t('classes.schedule')} description={formatSchedule(c.schedule)} left={(p) => <List.Icon {...p} icon="clock-outline" />} />
              <List.Item title={`${formatDate(c.start_date)} → ${formatDate(c.end_date)}`} left={(p) => <List.Icon {...p} icon="calendar-range" />} />
            </Card.Content>
          </Card>
        )}
      </AsyncView>
      <SectionTitle>{t('classes.students')}</SectionTitle>
      <AsyncView state={students}>
        {(rows) => (
          <>
            {rows.map((e) => (
              <List.Item
                key={e.id}
                title={e.student.full_name}
                description={e.student.phone ?? ''}
                left={(p) => <List.Icon {...p} icon="account" />}
                onPress={role === 'owner' || role === 'front_desk' ? () => router.push(`/student/${e.student.id}`) : undefined}
              />
            ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
