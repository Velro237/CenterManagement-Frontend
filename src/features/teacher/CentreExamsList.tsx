import { router, useFocusEffect } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Divider, List, Text } from 'react-native-paper';

import { listClasses } from '@/api/classes';
import { centrePassRule } from '@/api/grades';
import { EXAM_TYPES, listCentreExams, type CentreExamRow } from '@/api/teacher';
import { useActive } from '@/auth/AuthProvider';
import { ChipFilter, countActive, FilterBar } from '@/components/filters';
import { AsyncView, EmptyState, Panel } from '@/components/ui';
import { distinctOptions, matchesSearch, timingOf } from '@/lib/filters';
import { ExamFormDialog } from '@/features/exams/lazy';
import { useRight } from '@/features/staff/useRights';
import { formatDate, formatTime } from '@/lib/format';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { palette, radius, spacing } from '@/theme';

function ExamGroup({ exams, when }: { exams: CentreExamRow[]; when: 'upcoming' | 'past' }) {
  const { t } = useTranslation();
  if (!exams.length) return null;
  return (
    <Panel title={t(when === 'upcoming' ? 'exams.upcoming_centre' : 'exams.past_centre')}
      icon={when === 'upcoming' ? 'calendar-clock' : 'history'} testID={`centre-exams-${when}`}>
      {exams.map((exam, index) => {
        const type = t(`exams.type.${exam.type}`);
        const title = exam.title ?? type;
        const level = exam.level_key ?? exam.level;
        const description = [exam.retake_of && !title.includes(t('exams.retake')) ? t('exams.retake') : null, exam.class?.name, exam.room, level && !title.includes(level) ? level : null].filter(Boolean).join(' · ');
        return (
          <React.Fragment key={exam.id}>
            {index ? <Divider /> : null}
            <List.Item
              style={styles.examRow}
              testID={`centre-exam-${exam.id}`}
              title={title}
              titleStyle={styles.examTitle}
              titleNumberOfLines={2}
              description={description || undefined}
              descriptionNumberOfLines={2}
              left={() => (
                <View style={[styles.examDate, when === 'past' && styles.pastDate]}>
                  <Text variant="labelMedium" style={{ color: when === 'past' ? palette.muted : palette.brand }}>
                    {formatDate(exam.date)}
                  </Text>
                  {exam.start_time ? <Text variant="bodySmall" style={{ color: palette.muted }}>{formatTime(exam.start_time)}</Text> : null}
                </View>
              )}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => router.push(`/centre-exam/${exam.id}`)}
            />
          </React.Fragment>
        );
      })}
    </Panel>
  );
}

export function CentreExamsList() {
  const { t } = useTranslation();
  const { centreId, role, profileId } = useActive();
  const exams = useAsync(() => listCentreExams(centreId!), [centreId], !!centreId);
  const classes = useAsync(() => listClasses(centreId!), [centreId], !!centreId);
  const scale = useAsync(() => centrePassRule(centreId!), [centreId], !!centreId);
  useReloadOnReturn(exams.reload, useFocusEffect);
  useReloadOnReturn(classes.reload, useFocusEffect);
  useReloadOnReturn(scale.reload, useFocusEffect);
  const scheduleRight = useRight('schedule');
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [fType, setFType] = useState<CentreExamRow['type'] | null>(null);
  const [fWhen, setFWhen] = useState<'upcoming' | 'past' | null>(null);
  const [fClass, setFClass] = useState<string | null>(null);
  const [fLevel, setFLevel] = useState<string | null>(null);
  const examRows = useMemo(() => exams.data ?? [], [exams.data]);
  const classOpts = useMemo(() => distinctOptions(examRows, (e) => ({ value: e.class_id, label: e.class?.name })), [examRows]);
  const levelOpts = useMemo(() => distinctOptions(examRows, (e) => ({ value: e.level_key ?? e.level, label: e.level_key ?? e.level })), [examRows]);
  const examWhen = (e: CentreExamRow) => (timingOf(e.date, e.date) === 'past' ? 'past' : 'upcoming');
  const shownExams = examRows.filter(
    (e) =>
      (!fType || e.type === fType) &&
      (!fWhen || examWhen(e) === fWhen) &&
      (!fClass || e.class_id === fClass) &&
      (!fLevel || (e.level_key ?? e.level) === fLevel) &&
      matchesSearch(q, e.title, t(`exams.type.${e.type}`), e.class?.name, e.level_key ?? e.level, e.room),
  );
  const upcoming = shownExams.filter((exam) => examWhen(exam) === 'upcoming')
    .sort((a, b) => a.date.localeCompare(b.date) || (a.start_time ?? '').localeCompare(b.start_time ?? ''));
  const past = shownExams.filter((exam) => examWhen(exam) === 'past');
  // same rule as app.can_plan_exam: owner, class teacher, front desk with the right "schedule"
  const canCreate = role === 'teacher' || scheduleRight;
  const openClasses = (classes.data ?? []).filter((c) => timingOf(c.start_date, c.end_date) !== 'past' && (role !== 'teacher' || c.teacher_id === profileId));

  return (
    <>
      {canCreate ? (
        <Button testID="exam-new" icon="plus" mode="contained" style={{ alignSelf: 'flex-end' }} disabled={scale.loading || classes.loading} onPress={() => setOpen(true)}>
          {t('exams.new_exam')}
        </Button>
      ) : null}
      <AsyncView state={exams}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={t('exams.none')} />
          ) : (
            <>
              <FilterBar
                testID="exam-filters"
                placeholder={t('filters.search_exams')}
                search={q}
                onSearch={setQ}
                active={countActive(fType, fWhen, fClass, fLevel)}
                onReset={() => {
                  setFType(null);
                  setFWhen(null);
                  setFClass(null);
                  setFLevel(null);
                  setQ('');
                }}
                resultText={t('filters.results', { count: shownExams.length, total: rows.length })}
              >
                <ChipFilter
                  label={t('filters.when')}
                  testID="exam-filter-when"
                  value={fWhen}
                  onChange={setFWhen}
                  options={(['upcoming', 'past'] as const).map((v) => ({ value: v, label: t(`filters.class_timing.${v}`), count: rows.filter((e) => examWhen(e) === v).length }))}
                />
                <ChipFilter label={t('filters.type')} testID="exam-filter-type" value={fType} onChange={setFType} options={EXAM_TYPES.map((v) => ({ value: v, label: t(`exams.type.${v}`) }))} />
                <ChipFilter label={t('common.level')} testID="exam-filter-level" value={fLevel} onChange={setFLevel} options={levelOpts} />
                <ChipFilter label={t('common.class')} testID="exam-filter-class" value={fClass} onChange={setFClass} options={classOpts} />
              </FilterBar>
              {shownExams.length === 0 ? <EmptyState title={t('filters.no_match')} icon="filter-remove-outline" /> : null}
              <ExamGroup when="upcoming" exams={upcoming} />
              <ExamGroup when="past" exams={past} />
            </>
          )
        }
      </AsyncView>
      {open ? (
        <ExamFormDialog
          centreId={centreId!}
          classes={openClasses}
          defaults={scale.data}
          onDismiss={() => setOpen(false)}
          onSaved={(id) => {
            setOpen(false);
            router.push(`/centre-exam/${id}`);
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  examRow: { paddingVertical: spacing.xs, paddingHorizontal: 0 },
  examTitle: { fontWeight: '700' },
  examDate: { minWidth: 88, alignItems: 'center', justifyContent: 'center', padding: spacing.sm, backgroundColor: palette.brandSoft, borderRadius: radius.md },
  pastDate: { backgroundColor: palette.canvas },
});
