import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, DataTable, Dialog, Portal, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { getClassReadiness } from '@/api/practice';
import { addGrade, getGradebook } from '@/api/teacher';
import { useActive } from '@/auth/AuthProvider';
import { FilterBar } from '@/components/filters';
import { matchesSearch } from '@/lib/filters';
import { AsyncView, Screen } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { readinessColor } from '@/features/practice/ReadinessCard';
import { useAsync } from '@/lib/useAsync';
import { useRight } from '@/features/staff/useRights';

export default function GradebookScreen() {
  const { t } = useTranslation();
  const { classId } = useLocalSearchParams<{ classId: string }>();
  const { role } = useActive();
  const state = useAsync(() => getGradebook(classId), [classId], !!classId);
  const ready = useAsync(() => getClassReadiness(classId), [classId], !!classId);
  const readyBy = new Map((ready.data ?? []).map((r) => [r.student_id, r]));
  const [filter, setFilter] = useState<'all' | 'struggling'>('all');
  const [open, setOpen] = useState(false);
  const [g, setG] = useState({ assessment: '', module: 'grammar', max: '20', scores: {} as Record<string, string> });
  const gradeRight = useRight('grades');
  const [q, setQ] = useState('');
  const canGrade = role === 'teacher' || role === 'owner' || (role === 'front_desk' && gradeRight);

  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="gradebook">
      <Stack.Screen options={{ headerShown: true, title: t('gradebook.title') }} />
      <SegmentedButtons
        value={filter}
        onValueChange={(v) => setFilter(v as typeof filter)}
        buttons={[
          { value: 'all', label: t('common.all') },
          { value: 'struggling', label: t('gradebook.struggling'), icon: 'alert', testID: 'gradebook-struggling' },
        ]}
      />
      <FilterBar testID="gradebook-filters" placeholder={t('filters.search_students')} search={q} onSearch={setQ} active={0} onReset={() => setQ('')} />
      {canGrade ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button mode="contained" icon="clipboard-edit-outline" testID="gradebook-sheet" onPress={() => router.push(`/grades/${classId}`)}>
            {t('grades.enter')}
          </Button>
          <Button mode="outlined" icon="plus" onPress={() => setOpen(true)}>
            {t('gradebook.add_grade')}
          </Button>
        </View>
      ) : null}
      <AsyncView state={state}>
        {(rows) => (
          <ScrollView horizontal>
            <DataTable style={styles.table}>
              <DataTable.Header>
                <DataTable.Title style={styles.name}>{t('common.name')}</DataTable.Title>
                <DataTable.Title numeric>{t('gradebook.attendance')}</DataTable.Title>
                <DataTable.Title numeric>{t('gradebook.average')}</DataTable.Title>
                <DataTable.Title numeric>{t('gradebook.assignments')}</DataTable.Title>
                <DataTable.Title numeric>{t('readiness.short')}</DataTable.Title>
                <DataTable.Title style={styles.flags}> </DataTable.Title>
              </DataTable.Header>
              {rows
                .filter((r) => (filter === 'all' || r.struggling) && matchesSearch(q, r.full_name))
                .map((r) => (
                  <DataTable.Row key={r.student_id} testID={r.struggling ? 'gb-struggling-row' : 'gb-row'}>
                    <DataTable.Cell style={styles.name}>{r.full_name}</DataTable.Cell>
                    <DataTable.Cell numeric>{r.attendance_rate != null ? `${r.attendance_rate} %` : '–'}</DataTable.Cell>
                    <DataTable.Cell numeric>{r.grade_avg_pct != null ? `${r.grade_avg_pct} %` : '–'}</DataTable.Cell>
                    <DataTable.Cell numeric>
                      {r.submissions_done}/{r.submissions_total}
                    </DataTable.Cell>
                    <DataTable.Cell numeric testID="gb-readiness">
                      <Text style={{ color: readinessColor(readyBy.get(r.student_id)?.overall ?? null), fontWeight: readyBy.get(r.student_id)?.ready ? '700' : '400' }}>
                        {readyBy.get(r.student_id)?.overall != null ? `${readyBy.get(r.student_id)!.overall} %${readyBy.get(r.student_id)!.ready ? ' ✓' : ''}` : '–'}
                      </Text>
                    </DataTable.Cell>
                    <View style={[styles.flags, styles.flagCell]}>
                      {r.reasons.map((x) => (
                        <Chip key={x} compact textStyle={{ fontSize: 11 }} style={{ backgroundColor: '#FDECEC' }}>
                          {t(`gradebook.reasons.${x}`)}
                        </Chip>
                      ))}
                    </View>
                  </DataTable.Row>
                ))}
            </DataTable>
          </ScrollView>
        )}
      </AsyncView>
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)} style={{ maxHeight: '90%' }}>
          <Dialog.Title>{t('gradebook.add_grade')}</Dialog.Title>
          <Dialog.ScrollArea>
            <ScrollView contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
              <TextInput dense mode="outlined" label={t('gradebook.assessment')} value={g.assessment} onChangeText={(v) => setG((x) => ({ ...x, assessment: v }))} />
              <Picker label={t('common.module')} value={g.module} onChange={(v) => setG((x) => ({ ...x, module: v }))} options={['horen', 'lesen', 'schreiben', 'sprechen', 'grammar', 'vocab'].map((m) => ({ value: m, label: t(`learn.group.${m}`) }))} />
              <TextInput dense mode="outlined" label={t('assignments.max_score')} keyboardType="number-pad" value={g.max} onChangeText={(v) => setG((x) => ({ ...x, max: v.replace(/\D/g, '') }))} />
              {(state.data ?? []).map((r) => (
                <View key={r.student_id} style={styles.gradeRow}>
                  <Text style={{ flex: 1 }}>{r.full_name}</Text>
                  <TextInput dense mode="outlined" style={{ width: 80 }} keyboardType="decimal-pad" value={g.scores[r.student_id] ?? ''} onChangeText={(v) => setG((x) => ({ ...x, scores: { ...x.scores, [r.student_id]: v } }))} />
                </View>
              ))}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button
              disabled={!g.assessment || !Number(g.max)}
              onPress={async () => {
                const max = Number(g.max);
                for (const [student_id, v] of Object.entries(g.scores)) {
                  const score = Number(v.replace(',', '.'));
                  if (v !== '' && Number.isFinite(score) && score >= 0 && score <= max) {
                    await addGrade({ student_id, class_id: classId, assessment: g.assessment, module: g.module, score, max_score: max });
                  }
                }
                setOpen(false);
                setG({ assessment: '', module: 'grammar', max: '20', scores: {} });
                void state.reload();
              }}
            >
              {t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  table: { minWidth: 760 },
  name: { flex: 3 },
  flags: { flex: 4 },
  flagCell: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'center', paddingVertical: 4 },
  gradeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
