import * as DocumentPicker from 'expo-document-picker';
import { Stack } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Chip, DataTable, HelperText, SegmentedButtons, Text } from 'react-native-paper';

import { formatSchedule } from '@/api/classes';
import { autoMap, buildRows, FIELDS, type ImportKind, importErrorKey, type ImportResult, importRows, templateCsv } from '@/api/importData';
import { EXPORT_DATASETS, exportCentre } from '@/api/polish';
import { useActive, useFeature } from '@/auth/AuthProvider';
import { EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { downloadText, openUrlFrom } from '@/lib/open';
import type { Table } from '@/lib/sheet';
import { errorText } from '@/lib/errors';

function ExportCard({ centreId }: { centreId: string }) {
  const { t } = useTranslation();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (format: 'json' | 'csv' | 'xlsx', dataset?: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await openUrlFrom(async () => {
        const r = await exportCentre(centreId, format, dataset);
        setMsg(t('stats.exported', { rows: Object.values(r.counts).reduce((a, b) => a + b, 0) }));
        return r.url;
      });
    } catch (e) {
      setMsg(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card mode="outlined">
      <Card.Title title={t('data.export')} subtitle={t('data.export_hint')} subtitleNumberOfLines={3} />
      <Card.Content style={styles.gap}>
        <Row style={styles.wrap}>
          <Button mode="contained" icon="microsoft-excel" disabled={busy} loading={busy} onPress={() => void run('xlsx')} testID="export-xlsx">
            {t('data.export_xlsx')}
          </Button>
          <Button mode="outlined" icon="code-json" disabled={busy} onPress={() => void run('json')} testID="export-json">
            JSON
          </Button>
        </Row>
        <Text variant="labelLarge">{t('data.export_csv')}</Text>
        <Row style={styles.wrap}>
          {EXPORT_DATASETS.map((ds) => (
            <Chip key={ds} icon="file-delimited-outline" disabled={busy} onPress={() => void run('csv', ds)} testID={`export-csv-${ds}`}>
              {t(`data.dataset.${ds}`)}
            </Chip>
          ))}
        </Row>
        <HelperText type="info" testID="export-msg">
          {msg ?? t('stats.export_hint')}
        </HelperText>
      </Card.Content>
    </Card>
  );
}

function ImportCard({ centreId, kinds }: { centreId: string; kinds: ImportKind[] }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<ImportKind>(kinds[0]);
  const [file, setFile] = useState<{ name: string; table: Table } | null>(null);
  const [map, setMap] = useState<Record<string, number>>({});
  const [check, setCheck] = useState<ImportResult | null>(null);
  const [done, setDone] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => (file ? buildRows(file.table, map, kind) : []), [file, map, kind]);
  const ok = rows.filter((r) => r.problems.length === 0);
  const bad = rows.filter((r) => r.problems.length > 0);
  const fields = FIELDS[kind];
  const missingRequired = fields.filter((f) => f.required && (map[f.key] ?? -1) < 0);

  const reset = (k: ImportKind = kind, f = file) => {
    setKind(k);
    setCheck(null);
    setDone(null);
    setError(null);
    setMap(f ? autoMap(f.table.headers, k) : {});
  };
  const pick = async () => {
    setError(null);
    const r = await DocumentPicker.getDocumentAsync({
      type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
      copyToCacheDirectory: true,
    });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    try {
      const buf = a.file ? await a.file.arrayBuffer() : await (await fetch(a.uri)).arrayBuffer();
      const { readTable } = await import('@/lib/sheet');
      const table = readTable(a.name, new Uint8Array(buf));
      if (table.headers.length === 0) throw new Error(t('data.empty_file'));
      const f = { name: a.name, table };
      setFile(f);
      reset(kind, f);
    } catch (e) {
      setFile(null);
      setError(/xlsx|zip|invalid/i.test((e as Error).message) ? t('data.unreadable') : errorText(t, e));
    }
  };
  const send = async (dry: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const res = await importRows(centreId, kind, ok.map((r) => r.data), dry);
      if (dry) setCheck(res);
      else {
        setDone(res);
        setCheck(null);
      }
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  const serverText = (m?: string) => {
    const k = m ? importErrorKey(m) : null;
    return k ? t(k.key, { value: k.value }) : (m ?? '');
  };
  const result = done ?? check;
  const header = (key: string) => t(`data.field.${key}`);

  return (
    <Card mode="outlined">
      <Card.Title title={t('data.import')} subtitle={t('data.import_hint')} subtitleNumberOfLines={4} />
      <Card.Content style={styles.gap}>
        {kinds.length > 1 ? (
          <SegmentedButtons value={kind} onValueChange={(v) => reset(v as ImportKind)} buttons={kinds.map((k) => ({ value: k, label: t(`data.kind.${k}`), testID: `import-kind-${k}` }))} />
        ) : null}
        <Text variant="bodySmall">{t('data.columns', { list: fields.map((f) => `${header(f.key)}${f.required ? ' *' : ''}`).join(', ') })}</Text>
        <Text variant="bodySmall">{t(`data.kind_hint.${kind}`)}</Text>
        <Row style={styles.wrap}>
          <Button mode="contained-tonal" icon="file-upload-outline" onPress={() => void pick()} testID="import-pick">
            {file ? file.name : t('data.pick')}
          </Button>
          <Button mode="text" icon="file-download-outline" onPress={() => downloadText(`modele-${kind}.csv`, templateCsv(kind, header)) || setError(t('data.template_web'))} testID="import-template">
            {t('data.template')}
          </Button>
        </Row>
        {error ? <HelperText type="error" testID="import-error">{error}</HelperText> : null}
        {file ? (
          <>
            <Text testID="import-file-info">{t('data.file_info', { rows: file.table.rows.length, cols: file.table.headers.length })}</Text>
            <Text variant="titleSmall">{t('data.mapping')}</Text>
            <View style={styles.mapping}>
              {fields.map((f) => (
                <Picker
                  key={f.key}
                  testID={`map-${f.key}`}
                  label={`${header(f.key)}${f.required ? ' *' : ''}`}
                  value={String(map[f.key] ?? -1)}
                  options={[{ value: '-1', label: t('data.not_used') }, ...file.table.headers.map((h, i) => ({ value: String(i), label: h || `#${i + 1}` }))]}
                  onChange={(v) => {
                    setMap((m) => ({ ...m, [f.key]: Number(v) }));
                    setCheck(null);
                    setDone(null);
                  }}
                />
              ))}
            </View>
            {missingRequired.length ? <HelperText type="error">{t('data.missing_required', { list: missingRequired.map((f) => header(f.key)).join(', ') })}</HelperText> : null}
            <ScrollView horizontal>
              <DataTable style={{ minWidth: 640 }} testID="import-preview">
                <DataTable.Header>
                  <DataTable.Title style={styles.line}>#</DataTable.Title>
                  {fields.filter((f) => (map[f.key] ?? -1) >= 0).map((f) => (
                    <DataTable.Title key={f.key}>{header(f.key)}</DataTable.Title>
                  ))}
                </DataTable.Header>
                {rows.slice(0, 5).map((r) => (
                  <DataTable.Row key={r.line}>
                    <DataTable.Cell style={styles.line}>{r.line}</DataTable.Cell>
                    {fields.filter((f) => (map[f.key] ?? -1) >= 0).map((f) => (
                      <DataTable.Cell key={f.key} textStyle={r.problems.includes(f.key) ? styles.bad : undefined}>
                        {r.problems.includes(f.key) ? '⚠ ' : ''}
                        {f.key === 'schedule' && Array.isArray(r.data[f.key]) ? formatSchedule(r.data[f.key] as { weekday: number; start: string; end: string }[]) : String(r.data[f.key] ?? file.table.rows[r.line - 2][map[f.key]] ?? '')}
                      </DataTable.Cell>
                    ))}
                  </DataTable.Row>
                ))}
              </DataTable>
            </ScrollView>
            <Text testID="import-local">{t('data.local_summary', { ok: ok.length, bad: bad.length })}</Text>
            {bad.slice(0, 20).map((r) => (
              <Text key={r.line} variant="bodySmall" style={styles.bad}>
                {t('data.line', { n: r.line })}: {r.problems.map(header).join(', ')}
              </Text>
            ))}
            <Row style={styles.wrap}>
              <Button mode="outlined" icon="check-all" disabled={busy || ok.length === 0 || missingRequired.length > 0} loading={busy && !check} onPress={() => void send(true)} testID="import-check">
                {t('data.check')}
              </Button>
              <Button mode="contained" icon="database-import" disabled={busy || !check || check.summary.new + check.summary.existing === 0} loading={busy && !!check} onPress={() => void send(false)} testID="import-run">
                {t('data.run', { count: check ? check.summary.new : 0 })}
              </Button>
            </Row>
            {result ? (
              <Card mode="contained" testID={done ? 'import-done' : 'import-checked'}>
                <Card.Content style={styles.gap}>
                  <Text variant="titleSmall">{t(done ? 'data.done' : 'data.checked', result.summary)}</Text>
                  {result.rows
                    .filter((x) => x.status === 'error')
                    .slice(0, 30)
                    .map((x) => (
                      <Text key={x.row} variant="bodySmall" style={styles.bad}>
                        {t('data.line', { n: ok[x.row - 1]?.line ?? x.row })}: {serverText(x.message)}
                      </Text>
                    ))}
                </Card.Content>
              </Card>
            ) : null}
          </>
        ) : null}
      </Card.Content>
    </Card>
  );
}

/** Export (owner) and list import (owner: students, staff, classes; front desk: students). */
export default function DataScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const canImport = useFeature('import');
  if (!centreId) return null;
  const owner = role === 'owner';
  return (
    <Screen testID="data-screen">
      <Stack.Screen options={{ headerShown: true, title: t('data.title') }} />
      {owner ? <ExportCard centreId={centreId} /> : null}
      <SectionTitle>{t('data.import')}</SectionTitle>
      {canImport ? (
        <ImportCard centreId={centreId} kinds={owner ? ['classes', 'staff', 'students'] : ['students']} />
      ) : (
        <EmptyState icon="lock-outline" title={t('plan.locked', { feature: t('plan.feature.import') })} hint={t('plan.upgrade_hint')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 8 },
  wrap: { flexWrap: 'wrap' },
  mapping: { gap: 6 },
  line: { maxWidth: 48 },
  bad: { color: '#B3261E' },
});
