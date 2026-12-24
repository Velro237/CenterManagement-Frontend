import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, HelperText, Text, TextInput } from 'react-native-paper';

import type { ExamStudent } from '@/api/centreExams';
import { EXAM_MODULES, incompleteRows, lowModules, type ExamFormat, type ExamModule, type ModuleMax } from '@/api/teacher';
import { errorText } from '@/lib/errors';

type Mod = ExamModule;
type Scores = Record<Mod, string>;

export type ExamRowInput = { student_id: string } & Partial<Record<Mod, number | null>>;

const RED = '#B3261E';
const GREEN = '#1B7F3B';

/** "12,5" / "12.5" → 12.5; '' → null; anything else → NaN. */
function parse(v: string): number | null {
  const s = v.trim().replace(',', '.');
  if (s === '') return null;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

/**
 * Results of one centre exam: the points per module, each out of its own maximum.
 * A student has all modules they have to sit or none (not taken yet); the screen says why saving is not possible.
 * In a retake only the open modules can be typed; passed modules show the points carried over.
 */
export function ExamResultsEditor({
  students,
  moduleMax: max,
  format = 'goethe',
  moduleMin = null,
  readOnly = false,
  justSaved = false,
  onSave,
}: {
  students: ExamStudent[];
  moduleMax: ModuleMax;
  format?: ExamFormat | null;
  /** minimum per module of the pass rule; null = average rule, nothing is flagged */
  moduleMin?: number | null;
  /** shows the results without entry (no right to grade) */
  readOnly?: boolean;
  /** confirmation after the parent reloaded the saved results */
  justSaved?: boolean;
  onSave: (rows: ExamRowInput[]) => Promise<void>;
}) {
  const { t } = useTranslation();
  const byId = Object.fromEntries(students.map((s) => [s.student_id, s]));
  const savedScore = (id: string, m: Mod) => (byId[id].scores?.[m] != null ? Number(byId[id].scores?.[m]) : null);
  const [values, setValues] = useState<Record<string, Scores>>(() =>
    Object.fromEntries(students.map((s) => [s.student_id, Object.fromEntries(EXAM_MODULES.map((m) => [m, String(savedScore(s.student_id, m) ?? '')])) as Scores])),
  );
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(justSaved);
  const [error, setError] = useState<string | null>(null);

  const scoresOf = (id: string) => Object.fromEntries(EXAM_MODULES.map((m) => [m, parse(values[id][m])])) as Record<Mod, number | null>;
  // a planned later attempt builds on this result: it is closed
  const locked = (s: ExamStudent) => readOnly || s.next === 'planned';
  const cellBad = (id: string, m: Mod) => {
    const n = parse(values[id][m]);
    return n !== null && (Number.isNaN(n) || n < 0 || n > max[m]);
  };
  const name = (id: string) => byId[id]?.full_name ?? id;
  const label = (m: Mod) => t(format === 'telc' ? `exams.module_telc.${m}` : `exams.module.${m}`);

  const bad = students.flatMap((s) => s.modules.filter((m) => cellBad(s.student_id, m)).map((m) => ({ id: s.student_id, m })));
  const rows: ExamRowInput[] = students.map((s) => {
    const scores = scoresOf(s.student_id);
    return { student_id: s.student_id, ...Object.fromEntries(s.modules.map((m) => [m, scores[m]])) };
  });
  const incomplete = incompleteRows(rows, (id) => byId[id].modules);
  const changed = rows.filter((r) => byId[r.student_id].modules.some((m) => r[m] !== savedScore(r.student_id, m)));
  const canSave = !busy && bad.length === 0 && incomplete.length === 0 && changed.length > 0;

  return (
    <View style={{ gap: 8 }} testID="exam-results-editor">
      {readOnly ? null : <Text variant="bodySmall">{t('exams.complete_hint')}</Text>}
      {format === 'telc' ? <Text variant="bodySmall">{t('exams.telc_hint')}</Text> : null}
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
            const id = s.student_id;
            const lows = moduleMin && format !== 'telc' ? lowModules(scoresOf(id), max, moduleMin) : [];
            const isIncomplete = incomplete.includes(id);
            const unchanged = !changed.some((c) => c.student_id === id);
            const status =
              s.next === 'planned' || s.next === 'no_retake_left' || s.next === 'missed'
                ? t(`exams.next.${s.next}`)
                : s.next === 'retake'
                  ? t('exams.next.retake', { modules: (s.failed_modules.length ? s.failed_modules : EXAM_MODULES).map(label).join(', ') })
                  : null;
            return (
              <View key={id} style={styles.row} testID={`exam-row-${id}`}>
                <View style={styles.name}>
                  <Text style={isIncomplete ? { color: RED } : null} numberOfLines={1}>
                    {s.full_name}
                  </Text>
                  {s.attempt > 1 ? <Text variant="bodySmall" testID={`exam-attempt-${id}`}>{t('exams.attempt', { n: s.attempt })}</Text> : null}
                </View>
                {EXAM_MODULES.map((m) =>
                  s.modules.includes(m) ? (
                    <TextInput
                      key={m}
                      testID={`exam-${id}-${m}`}
                      dense
                      mode="outlined"
                      style={styles.cell}
                      keyboardType="decimal-pad"
                      accessibilityLabel={`${s.full_name} ${label(m)}`}
                      value={values[id][m]}
                      editable={!locked(s)}
                      error={cellBad(id, m) || lows.includes(m) || (isIncomplete && values[id][m].trim() === '')}
                      onChangeText={(v) => {
                        setSaved(false);
                        setValues((x) => ({ ...x, [id]: { ...x[id], [m]: v } }));
                      }}
                    />
                  ) : (
                    <View key={m} style={[styles.cell, styles.carried]} testID={`exam-carried-${id}-${m}`}>
                      <Text>{values[id][m] || '–'}</Text>
                      <Text variant="labelSmall" style={{ color: GREEN }}>{t('exams.carried')}</Text>
                    </View>
                  ),
                )}
                <View style={[styles.flagHead, { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }]}>
                  {unchanged && s.passed != null ? (
                    <Text testID={`exam-result-${id}`} style={{ color: s.passed ? GREEN : RED, fontWeight: '700' }}>
                      {s.passed ? t('exams.passed') : t('exams.not_passed')}
                    </Text>
                  ) : null}
                  {s.modules.some((m) => cellBad(id, m)) ? (
                    <Text testID={`exam-bad-${id}`} style={{ color: RED, fontSize: 12, fontWeight: '700' }}>
                      {t('exams.row_bad')}
                    </Text>
                  ) : isIncomplete ? (
                    <Text testID={`exam-missing-${id}`} style={{ color: RED, fontSize: 12, fontWeight: '700' }}>
                      {t(s.modules.length < 4 ? 'exams.row_incomplete_retake' : 'exams.row_incomplete')}
                    </Text>
                  ) : lows.length > 0 ? (
                    <Chip testID={`exam-flag-${id}`} compact icon="alert" style={{ backgroundColor: '#FDECEC' }} textStyle={{ fontSize: 11 }}>
                      {t('exams.low_flag', { modules: lows.map(label).join(', '), min: moduleMin })}
                    </Chip>
                  ) : null}
                  {unchanged && status ? <Text variant="bodySmall" testID={`exam-next-${id}`}>{status}</Text> : null}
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
      {readOnly ? null : <Button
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
      </Button>}
      {!readOnly && !busy && changed.length === 0 && !saved ? <HelperText type="info">{t('exams.nothing_changed')}</HelperText> : null}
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
  carried: { alignItems: 'center', justifyContent: 'center' },
  cellHead: { width: 96, fontSize: 12, fontWeight: '700' },
  flagHead: { width: 300 },
});
