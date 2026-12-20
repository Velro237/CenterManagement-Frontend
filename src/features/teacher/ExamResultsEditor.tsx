import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, HelperText, Text, TextInput } from 'react-native-paper';

import { EXAM_MODULES, incompleteRows, lowModules, type ExamFormat, type ExamModule, type ModuleMax } from '@/api/teacher';
import { errorText } from '@/lib/errors';

type Mod = ExamModule;
type Scores = Record<Mod, string>;

export interface ExamRowInput {
  student_id: string;
  lesen: number | null;
  horen: number | null;
  schreiben: number | null;
  sprechen: number | null;
}

const RED = '#B3261E';
const GREEN = '#1B7F3B';

/** "12,5" / "12.5" → 12.5; '' → null; anything else → NaN. */
function parse(v: string): number | null {
  const s = v.trim().replace(',', '.');
  if (s === '') return null;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

/**
 * Results of one centre exam: four module scores per student, each out of its own maximum.
 * A student has all four scores or none (not taken yet); the screen says why saving is not possible.
 */
export function ExamResultsEditor({
  students,
  initial,
  maxPerModule,
  moduleMax,
  format = 'goethe',
  onSave,
}: {
  students: { id: string; full_name: string }[];
  initial: Record<string, Partial<Record<Mod, number | null>> & { passed?: boolean | null }>;
  /** one maximum for every module (older exams); moduleMax wins when given */
  maxPerModule: number;
  moduleMax?: ModuleMax | null;
  format?: ExamFormat | null;
  onSave: (rows: ExamRowInput[]) => Promise<void>;
}) {
  const { t } = useTranslation();
  const max: ModuleMax = moduleMax ?? { lesen: maxPerModule, horen: maxPerModule, schreiben: maxPerModule, sprechen: maxPerModule };
  const start = () =>
    Object.fromEntries(students.map((s) => [s.id, Object.fromEntries(EXAM_MODULES.map((m) => [m, initial[s.id]?.[m] != null ? String(Number(initial[s.id]?.[m])) : ''])) as Scores]));
  const [values, setValues] = useState<Record<string, Scores>>(start);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rowOf = (id: string): ExamRowInput => ({
    student_id: id,
    lesen: parse(values[id].lesen),
    horen: parse(values[id].horen),
    schreiben: parse(values[id].schreiben),
    sprechen: parse(values[id].sprechen),
  });
  const cellBad = (id: string, m: Mod) => {
    const n = parse(values[id][m]);
    return n !== null && (Number.isNaN(n) || n < 0 || n > max[m]);
  };
  const name = (id: string) => students.find((s) => s.id === id)?.full_name ?? id;
  const label = (m: Mod) => t(format === 'telc' ? `exams.module_telc.${m}` : `exams.module.${m}`);

  const bad = students.flatMap((s) => EXAM_MODULES.filter((m) => cellBad(s.id, m)).map((m) => ({ id: s.id, m })));
  const rows = students.map((s) => rowOf(s.id));
  const incomplete = incompleteRows(rows);
  const changed = rows.filter((r) => EXAM_MODULES.some((m) => r[m] !== (initial[r.student_id]?.[m] != null ? Number(initial[r.student_id]?.[m]) : null)));
  const canSave = !busy && bad.length === 0 && incomplete.length === 0 && changed.length > 0;

  return (
    <View style={{ gap: 8 }} testID="exam-results-editor">
      <Text variant="bodySmall">{t('exams.complete_hint')}</Text>
      <Text variant="bodySmall">{format === 'telc' ? t('exams.telc_hint') : t('exams.embassy_hint')}</Text>
      <ScrollView horizontal>
        <View style={{ minWidth: 860, gap: 4 }}>
          <View style={styles.row}>
            <Text style={styles.name}>{t('common.name')}</Text>
            {EXAM_MODULES.map((m) => (
              <Text key={m} style={styles.cellHead} numberOfLines={2} testID={`exam-head-${m}`}>
                {label(m)} /{max[m]}
              </Text>
            ))}
            <Text style={styles.flagHead}> </Text>
          </View>
          {students.map((s) => {
            const r = rowOf(s.id);
            const lows = lowModules(r, max);
            const isIncomplete = incomplete.includes(s.id);
            const passed = initial[s.id]?.passed;
            const unchanged = !changed.some((c) => c.student_id === s.id);
            return (
              <View key={s.id} style={styles.row} testID={`exam-row-${s.id}`}>
                <Text style={[styles.name, isIncomplete ? { color: RED } : null]} numberOfLines={1}>
                  {s.full_name}
                </Text>
                {EXAM_MODULES.map((m) => (
                  <TextInput
                    key={m}
                    testID={`exam-${s.id}-${m}`}
                    dense
                    mode="outlined"
                    style={styles.cell}
                    keyboardType="decimal-pad"
                    accessibilityLabel={`${s.full_name} ${label(m)}`}
                    value={values[s.id][m]}
                    error={cellBad(s.id, m) || lows.includes(m) || (isIncomplete && values[s.id][m].trim() === '')}
                    onChangeText={(v) => {
                      setSaved(false);
                      setValues((x) => ({ ...x, [s.id]: { ...x[s.id], [m]: v } }));
                    }}
                  />
                ))}
                <View style={[styles.flagHead, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                  {unchanged && passed != null ? (
                    <Text testID={`exam-result-${s.id}`} style={{ color: passed ? GREEN : RED, fontWeight: '700' }}>
                      {passed ? t('exams.passed') : t('exams.not_passed')}
                    </Text>
                  ) : null}
                  {EXAM_MODULES.some((m) => cellBad(s.id, m)) ? (
                    <Text testID={`exam-bad-${s.id}`} style={{ color: RED, fontSize: 12, fontWeight: '700' }}>
                      {t('exams.row_bad')}
                    </Text>
                  ) : isIncomplete ? (
                    <Text testID={`exam-missing-${s.id}`} style={{ color: RED, fontSize: 12, fontWeight: '700' }}>
                      {t('exams.row_incomplete')}
                    </Text>
                  ) : lows.length > 0 ? (
                    <Chip testID={`exam-flag-${s.id}`} compact icon="alert" style={{ backgroundColor: '#FDECEC' }} textStyle={{ fontSize: 11 }}>
                      {t('exams.low_flag', { modules: lows.map((l) => label(l as Mod)).join(', ') })}
                    </Chip>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {bad.length > 0 ? (
        <HelperText type="error" testID="exam-invalid">
          {t('exams.invalid_scores', {
            list: bad
              .slice(0, 5)
              .map((b) => `${name(b.id)} · ${label(b.m)} « ${values[b.id][b.m]} » (0 – ${max[b.m]})`)
              .join(' ; '),
          })}
        </HelperText>
      ) : null}
      {incomplete.length > 0 ? (
        <HelperText type="error" testID="exam-incomplete">
          {t('exams.incomplete_rows', { names: incomplete.map(name).join(', ') })}
        </HelperText>
      ) : null}
      <Button
        testID="exam-save"
        mode="contained"
        disabled={!canSave}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          setError(null);
          try {
            await onSave(changed);
            setSaved(true);
          } catch (e) {
            setError(errorText(t, e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {t('exams.save_results')}
      </Button>
      {!busy && changed.length === 0 && !saved ? <HelperText type="info">{t('exams.nothing_changed')}</HelperText> : null}
      {saved ? <Text testID="exam-saved">✅ {t('exams.saved')}</Text> : null}
      {error ? (
        <HelperText type="error" testID="exam-error">
          {error}
        </HelperText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { width: 180 },
  cell: { width: 96 },
  cellHead: { width: 96, fontSize: 12, fontWeight: '700' },
  flagHead: { width: 300 },
});
