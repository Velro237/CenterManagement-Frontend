import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, List, Portal, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { listClasses } from '@/api/classes';
import { centrePassRule } from '@/api/grades';
import { createCentreExam, EXAM_FORMATS, EXAM_MODULES, formatModuleMax, listCentreExams, type CentreExamRow, type ExamFormat, type ExamModule } from '@/api/teacher';
import { useActive } from '@/auth/AuthProvider';
import { ChipFilter, countActive, FilterBar } from '@/components/filters';
import { AsyncView, EmptyState, SectionTitle } from '@/components/ui';
import { distinctOptions, matchesSearch, timingOf } from '@/lib/filters';
import { Picker } from '@/features/common/Picker';
import { formatDate, isoDateFromToday } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { levelLabel, withLevel } from '@/lib/levels';
import { DateInput } from '@/components/DateInput';
import { errorText } from '@/lib/errors';

const TYPES = ['partial', 'end_of_level', 'mock', 'placement'] as const;
type MaxText = Record<ExamModule, string>;
const maxText = (format: ExamFormat, scale: number): MaxText =>
  Object.fromEntries(Object.entries(formatModuleMax(format, scale)).map(([k, v]) => [k, String(v)])) as MaxText;

export function CentreExamsList() {
  const { t } = useTranslation();
  const { centreId, role, profileId } = useActive();
  const exams = useAsync(() => listCentreExams(centreId!), [centreId], !!centreId);
  const classes = useAsync(() => listClasses(centreId!), [centreId], !!centreId);
  const scale = useAsync(() => centrePassRule(centreId!), [centreId], !!centreId);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ class_id: '', type: 'partial' as CentreExamRow['type'], date: isoDateFromToday(14), room: '' });
  const [format, setFormat] = useState<ExamFormat>('goethe');
  const [max, setMax] = useState<MaxText>(maxText('goethe', 60));
  const [error, setError] = useState<string | null>(null);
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
  const canCreate = role === 'teacher' || role === 'owner' || role === 'front_desk';
  // a teacher creates exams for their own courses
  const myClasses = (classes.data ?? []).filter((c) => role !== 'teacher' || !c.teacher_id || c.teacher_id === profileId);
  const maxOk = EXAM_MODULES.every((m) => /^\d+$/.test(max[m]) && Number(max[m]) >= 1 && Number(max[m]) <= 1000);
  const openDialog = () => {
    const fmt = scale.data?.exam_format ?? 'goethe';
    setFormat(fmt);
    setMax(maxText(fmt, scale.data?.grade_scale ?? 60));
    setError(null);
    setOpen(true);
  };

  return (
    <>
      <SectionTitle
        right={
          canCreate ? (
            <Button testID="exam-new" icon="plus" compact onPress={openDialog}>
              {t('exams.new_exam')}
            </Button>
          ) : undefined
        }
      >
        {t('exams.centre_exams')}
      </SectionTitle>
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
                <ChipFilter label={t('filters.type')} testID="exam-filter-type" value={fType} onChange={setFType} options={TYPES.map((v) => ({ value: v, label: t(`exams.type.${v}`) }))} />
                <ChipFilter label={t('common.level')} testID="exam-filter-level" value={fLevel} onChange={setFLevel} options={levelOpts} />
                <ChipFilter label={t('common.class')} testID="exam-filter-class" value={fClass} onChange={setFClass} options={classOpts} />
              </FilterBar>
              {shownExams.length === 0 ? <EmptyState title={t('filters.no_match')} icon="filter-remove-outline" /> : null}
              {shownExams.map((e) => (
                <List.Item
                  key={e.id}
                  testID={`centre-exam-${e.id}`}
                  title={e.title ?? t(`exams.type.${e.type}`)}
                  description={`${t(`exams.type.${e.type}`)} · ${e.level_key ?? e.level ?? ''} · ${e.class?.name ?? ''} · ${formatDate(e.date)}${e.room ? ` · ${e.room}` : ''}`}
                  left={(p) => <List.Icon {...p} icon="file-document-edit-outline" />}
                  onPress={() => router.push(`/centre-exam/${e.id}`)}
                />
              ))}
            </>
          )
        }
      </AsyncView>
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Title>{t('exams.new_exam')}</Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            <Picker testID="exam-class" label={t('common.class')} value={f.class_id} onChange={(v) => setF((x) => ({ ...x, class_id: v }))} options={myClasses.map((c) => ({ value: c.id, label: withLevel(levelLabel(t, c.level), c.name) }))} />
            <SegmentedButtons
              value={f.type}
              onValueChange={(v) => setF((x) => ({ ...x, type: v as CentreExamRow['type'] }))}
              buttons={TYPES.map((v) => ({ value: v, label: t(`exams.type.${v}`), testID: `exam-type-${v}` }))}
            />
            <Text variant="labelMedium">{t('exams.format_label')}</Text>
            <SegmentedButtons
              value={format}
              onValueChange={(v) => {
                setFormat(v as ExamFormat);
                setMax(maxText(v as ExamFormat, scale.data?.grade_scale ?? 60));
              }}
              buttons={EXAM_FORMATS.map((v) => ({ value: v, label: t(`exams.format.${v}`), testID: `exam-format-${v}` }))}
            />
            <DateInput dense mode="outlined" label={t('exams.date')} value={f.date} onChangeText={(v) => setF((x) => ({ ...x, date: v }))} />
            <TextInput dense mode="outlined" label={t('classes.room')} value={f.room} onChangeText={(v) => setF((x) => ({ ...x, room: v }))} />
            {format === 'telc' ? (
              EXAM_MODULES.map((m) => (
                <TextInput
                  key={m}
                  dense
                  mode="outlined"
                  testID={`exam-max-${m}`}
                  label={`${t(`exams.module_telc.${m}`)} · ${t('exams.max_points')}`}
                  keyboardType="number-pad"
                  value={max[m]}
                  onChangeText={(v) => setMax((x) => ({ ...x, [m]: v.replace(/\D/g, '') }))}
                />
              ))
            ) : (
              <TextInput
                dense
                mode="outlined"
                testID="exam-max"
                label={t('exams.max_points')}
                keyboardType="number-pad"
                value={max.lesen}
                onChangeText={(v) => {
                  const d = v.replace(/\D/g, '');
                  setMax({ lesen: d, horen: d, schreiben: d, sprechen: d });
                }}
              />
            )}
            <HelperText type={maxOk ? 'info' : 'error'}>{maxOk ? t(`exams.format_hint.${format}`) : t('exams.max_invalid')}</HelperText>
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button
              testID="exam-create"
              disabled={!f.class_id || !/^\d{4}-\d{2}-\d{2}$/.test(f.date) || !maxOk}
              onPress={async () => {
                const cls = classes.data?.find((c) => c.id === f.class_id);
                setError(null);
                let r: { id: string };
                try {
                  r = await createCentreExam({
                  centre_id: centreId!,
                  class_id: f.class_id,
                  type: f.type,
                  title: `${t(`exams.type.${f.type}`)} ${levelLabel(t, cls?.level)}`,
                  level: cls?.level?.code ?? null,
                  date: f.date,
                  start_time: null,
                  room: f.room || null,
                  format,
                  module_max: { lesen: Number(max.lesen), horen: Number(max.horen), schreiben: Number(max.schreiben), sprechen: Number(max.sprechen) },
                  });
                } catch (e) {
                  setError(errorText(t, e));
                  return;
                }
                setOpen(false);
                router.push(`/centre-exam/${r.id}`);
              }}
            >
              {t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
