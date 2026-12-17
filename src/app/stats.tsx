import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { Button, Card, DataTable, SegmentedButtons } from 'react-native-paper';

import { getTrends } from '@/api/polish';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Screen, SectionTitle } from '@/components/ui';
import { BarChart, compactXAF, monthLabel } from '@/features/polish/BarChart';
import { useAsync } from '@/lib/useAsync';

const pct = (n: number) => `${Math.round(n)}%`;

/** Owner statistics & trends (export and import live in /data). */
export default function StatsScreen() {
  const { t, i18n } = useTranslation();
  const { centreId } = useActive();
  const [months, setMonths] = useState(6);
  const trends = useAsync(() => getTrends(centreId!, months), [centreId, months], !!centreId);
  return (
    <Screen testID="stats-screen" refreshing={trends.loading} onRefresh={trends.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('stats.title') }} />
      <SegmentedButtons
        value={String(months)}
        onValueChange={(v) => setMonths(Number(v))}
        buttons={[3, 6, 12].map((m) => ({ value: String(m), label: t('stats.months', { count: m }), testID: `stats-months-${m}` }))}
      />
      <AsyncView state={trends}>
        {(d) => {
          const series = (k: 'income' | 'new_students' | 'attendance_rate' | 'pass_rate' | 'mock_avg') => d.months.map((m) => ({ label: monthLabel(m.month, i18n.language), value: m[k] }));
          return (
            <>
              {(
                [
                  ['income', compactXAF, '#0F9D58'],
                  ['new_students', String, '#0B5FFF'],
                  ['attendance_rate', pct, '#6A1B9A'],
                  ['pass_rate', pct, '#F57C00'],
                  ['mock_avg', pct, '#00838F'],
                ] as const
              ).map(([k, f, c]) => (
                <Card key={k} mode="outlined">
                  <Card.Title title={t(`stats.${k}`)} />
                  <Card.Content>
                    <BarChart data={series(k)} format={f} color={c} testID={`chart-${k}`} />
                  </Card.Content>
                </Card>
              ))}
              <SectionTitle>{t('stats.teachers')}</SectionTitle>
              <ScrollView horizontal>
                <DataTable style={{ minWidth: 620 }} testID="stats-teachers">
                  <DataTable.Header>
                    <DataTable.Title style={{ flex: 2 }}>{t('common.name')}</DataTable.Title>
                    <DataTable.Title numeric>{t('stats.classes')}</DataTable.Title>
                    <DataTable.Title numeric>{t('stats.hours')}</DataTable.Title>
                    <DataTable.Title numeric>{t('stats.attendance_rate')}</DataTable.Title>
                    <DataTable.Title numeric>{t('stats.grade_avg')}</DataTable.Title>
                    <DataTable.Title numeric>{t('stats.pass_rate')}</DataTable.Title>
                  </DataTable.Header>
                  {d.teachers.map((x) => (
                    <DataTable.Row key={x.teacher_id}>
                      <DataTable.Cell style={{ flex: 2 }}>{x.name}</DataTable.Cell>
                      <DataTable.Cell numeric>{x.classes}</DataTable.Cell>
                      <DataTable.Cell numeric>{x.hours ?? '–'}</DataTable.Cell>
                      <DataTable.Cell numeric>{x.attendance_rate != null ? `${x.attendance_rate} %` : '–'}</DataTable.Cell>
                      <DataTable.Cell numeric>{x.grade_avg != null ? `${x.grade_avg} %` : '–'}</DataTable.Cell>
                      <DataTable.Cell numeric>{x.pass_rate != null ? `${x.pass_rate} %` : '–'}</DataTable.Cell>
                    </DataTable.Row>
                  ))}
                </DataTable>
              </ScrollView>
            </>
          );
        }}
      </AsyncView>
      <Button icon="database-export-outline" mode="outlined" onPress={() => router.push('/data')} testID="stats-open-data">
        {t('data.title')}
      </Button>
    </Screen>
  );
}
