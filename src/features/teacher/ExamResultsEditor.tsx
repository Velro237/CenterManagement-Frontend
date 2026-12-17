import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, Text, TextInput } from 'react-native-paper';

import { lowModules } from '@/api/teacher';

const MODULES = ['lesen', 'horen', 'schreiben', 'sprechen'] as const;
type Mod = (typeof MODULES)[number];
type Scores = Record<Mod, string>;

export interface ExamRowInput {
  student_id: string;
  lesen: number | null;
  horen: number | null;
  schreiben: number | null;
  sprechen: number | null;
}

export function ExamResultsEditor({
  students,
  initial,
  maxPerModule,
  onSave,
}: {
  students: { id: string; full_name: string }[];
  initial: Record<string, Partial<Record<Mod, number | null>>>;
  maxPerModule: number;
  onSave: (rows: ExamRowInput[]) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState<Record<string, Scores>>(() =>
    Object.fromEntries(students.map((s) => [s.id, Object.fromEntries(MODULES.map((m) => [m, initial[s.id]?.[m] != null ? String(initial[s.id]?.[m]) : ''])) as Scores])),
  );
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const parse = (v: string) => (v === '' ? null : Number(v.replace(',', '.')));
  const rowOf = (id: string): ExamRowInput => ({ student_id: id, lesen: parse(values[id].lesen), horen: parse(values[id].horen), schreiben: parse(values[id].schreiben), sprechen: parse(values[id].sprechen) });
  const invalid = students.some((s) => MODULES.some((m) => {
    const n = parse(values[s.id][m]);
    return n !== null && (!Number.isFinite(n) || n < 0 || n > maxPerModule);
  }));

  return (
    <View style={{ gap: 8 }} testID="exam-results-editor">
      <Text variant="bodySmall">{t('exams.embassy_hint')}</Text>
      <ScrollView horizontal>
        <View style={{ minWidth: 640, gap: 4 }}>
          <View style={styles.row}>
            <Text style={styles.name}>{t('common.name')}</Text>
            {MODULES.map((m) => (
              <Text key={m} style={styles.cellHead}>
                {t(`exams.module.${m}`)} /{maxPerModule}
              </Text>
            ))}
            <Text style={styles.flagHead}> </Text>
          </View>
          {students.map((s) => {
            const lows = lowModules(rowOf(s.id), maxPerModule);
            return (
              <View key={s.id} style={styles.row} testID={`exam-row-${s.id}`}>
                <Text style={styles.name} numberOfLines={1}>
                  {s.full_name}
                </Text>
                {MODULES.map((m) => (
                  <TextInput
                    key={m}
                    testID={`exam-${s.id}-${m}`}
                    dense
                    mode="outlined"
                    style={styles.cell}
                    keyboardType="decimal-pad"
                    value={values[s.id][m]}
                    error={lows.includes(m)}
                    onChangeText={(v) => setValues((x) => ({ ...x, [s.id]: { ...x[s.id], [m]: v } }))}
                  />
                ))}
                <View style={styles.flagHead}>
                  {lows.length > 0 ? (
                    <Chip testID={`exam-flag-${s.id}`} compact icon="alert" style={{ backgroundColor: '#FDECEC' }} textStyle={{ fontSize: 11 }}>
                      {t('exams.low_flag', { modules: lows.map((l) => t(`exams.module.${l}`)).join(', ') })}
                    </Chip>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <Button
        testID="exam-save"
        mode="contained"
        disabled={invalid || busy}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await onSave(students.map((s) => rowOf(s.id)).filter((r) => MODULES.some((m) => r[m] !== null)));
            setSaved(true);
          } finally {
            setBusy(false);
          }
        }}
      >
        {t('exams.save_results')}
      </Button>
      {saved ? <Text testID="exam-saved">✅ {t('exams.saved')}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { width: 180 },
  cell: { width: 80 },
  cellHead: { width: 80, fontSize: 12, fontWeight: '700' },
  flagHead: { width: 200 },
});
