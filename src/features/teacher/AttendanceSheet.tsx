import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Text, TouchableRipple } from 'react-native-paper';

import type { AttendanceStatus, RosterEntry } from '@/api/teacher';
import { statusColors } from '@/theme';

const STATUSES: AttendanceStatus[] = ['present', 'late', 'absent', 'excused'];

/** One tap per student. Large touch targets for cheap phones. */
export function AttendanceSheet({
  roster,
  onSave,
  saveLabel,
  savedLabel,
}: {
  roster: RosterEntry[];
  saveLabel?: string;
  savedLabel?: (count: number) => string;
  onSave: (rows: { student_id: string; status: AttendanceStatus }[]) => Promise<void | { queued: boolean }>;
}) {
  const { t } = useTranslation();
  const [marks, setMarks] = useState<Record<string, AttendanceStatus | null>>(() => Object.fromEntries(roster.map((r) => [r.student_id, r.status])));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [queued, setQueued] = useState(false);
  const unmarked = roster.filter((r) => !marks[r.student_id]).length;

  const save = async () => {
    setBusy(true);
    try {
      const rows = roster.filter((r) => marks[r.student_id]).map((r) => ({ student_id: r.student_id, status: marks[r.student_id] as AttendanceStatus }));
      const r = await onSave(rows);
      setQueued(!!(r && r.queued));
      setSaved(rows.length);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root} testID="attendance-sheet">
      <View style={styles.toolbar}>
        <Button testID="attendance-all-present" mode="outlined" icon="check-all" onPress={() => setMarks(Object.fromEntries(roster.map((r) => [r.student_id, 'present'])))}>
          {t('attendance.all_present')}
        </Button>
        <Text testID="attendance-unmarked">{t('attendance.unmarked', { count: unmarked })}</Text>
      </View>
      {roster.map((r) => (
        <View key={r.student_id} style={styles.row} testID={`att-row-${r.student_id}`}>
          <Text style={styles.name} numberOfLines={1}>
            {r.full_name}
          </Text>
          <View style={styles.buttons}>
            {STATUSES.map((s) => {
              const active = marks[r.student_id] === s;
              return (
                <TouchableRipple
                  key={s}
                  testID={`att-${r.student_id}-${s}`}
                  accessibilityLabel={`${r.full_name} ${t(`attendance.${s}`)}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => setMarks((m) => ({ ...m, [r.student_id]: s }))}
                  style={[styles.btn, { borderColor: statusColors[s], backgroundColor: active ? statusColors[s] : 'transparent' }]}
                >
                  <Text style={{ color: active ? '#fff' : statusColors[s], fontWeight: '700' }}>{t(`attendance.short.${s}`)}</Text>
                </TouchableRipple>
              );
            })}
          </View>
        </View>
      ))}
      <Button testID="attendance-save" mode="contained" icon="content-save" onPress={() => void save()} loading={busy} disabled={busy} style={styles.save}>
        {saveLabel ?? t('attendance.save')}
      </Button>
      {saved !== null ? (
        <Text testID="attendance-saved" style={styles.saved}>
          {queued ? `⏳ ${t('offline.saved_later', { count: saved })}` : `✅ ${savedLabel ? savedLabel(saved) : t('attendance.saved', { count: saved })}`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 6 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#D1D5DB' },
  name: { flex: 1, fontSize: 16 },
  buttons: { flexDirection: 'row', gap: 6 },
  btn: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  save: { marginTop: 12 },
  saved: { textAlign: 'center', marginTop: 8 },
});
