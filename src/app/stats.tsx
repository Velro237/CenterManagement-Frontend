import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { Button, Card, DataTable, HelperText, SegmentedButtons } from 'react-native-paper';

import { exportCentre, getTrends } from '@/api/polish';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle } from '@/components/ui';
import { BarChart, compactXAF, monthLabel } from '@/features/polish/BarChart';
import { openUrl } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';

const pct = (n: number) => `${Math.round(n)}%`;

/** Owner statistics & trends + data export (logged). */
export default function StatsScreen() {
  const { t, i18n } = useTranslation();
  const { centreId } = useActive();
  const [months, setMonths] = useState(6);
  const trends = useAsync(() => getTrends(centreId!, months), [centreId, months], !!centreId);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const doExport = async (format: 'json' | 'csv', dataset?: string) => {
    setBusy(true);
    setExportMsg(null);
    try {
      const r = await exportCentre(centreId!, format, dataset);
      setExportMsg(t('stats.exported', { rows: Object.values(r.counts).reduce((a, b) => a + b, 0) }));
      await openUrl(r.url);
    } catch (e) {
      setExportMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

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
      <SectionTitle>{t('stats.export')}</SectionTitle>
      <Row style={{ flexWrap: 'wrap' }}>
        <Button icon="code-json" mode="outlined" disabled={busy} onPress={() => doExport('json')} testID="export-json">
          {t('stats.export_all')}
        </Button>
        {['students', 'payments', 'fees', 'attendance', 'grades'].map((ds) => (
          <Button key={ds} icon="file-delimited-outline" compact disabled={busy} onPress={() => doExport('csv', ds)} testID={`export-csv-${ds}`}>
            {t(`stats.dataset.${ds}`)}
          </Button>
        ))}
      </Row>
      <HelperText type="info" testID="export-msg">
        {exportMsg ?? t('stats.export_hint')}
      </HelperText>
    </Screen>
  );
}
