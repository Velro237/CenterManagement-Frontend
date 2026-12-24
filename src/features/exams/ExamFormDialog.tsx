import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { Button, Dialog, HelperText, Portal, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { saveCentreExam } from '@/api/centreExams';
import type { CentrePassRule } from '@/api/grades';
import type { ClassRow } from '@/api/types';
import { EXAM_FORMATS, EXAM_MODULES, EXAM_TYPES, formatModuleMax, type CentreExamRow, type ExamFormat, type ExamModule } from '@/api/teacher';
import { Picker } from '@/features/common/Picker';
import { errorText } from '@/lib/errors';
import { isoDateFromToday } from '@/lib/format';
import { levelLabel, withLevel } from '@/lib/levels';
import { SlotFields, slotForm, slotInput, slotValid } from './SlotFields';

type MaxText = Record<ExamModule, string>;
const maxText = (format: ExamFormat, scale: number): MaxText =>
  Object.fromEntries(Object.entries(formatModuleMax(format, scale)).map(([k, v]) => [k, String(v)])) as MaxText;

/** Plan an exam of a course, or (with `exam`) change title, date, time and room of a planned one. Mount it only while it is open. */
export function ExamFormDialog({ centreId, exam, classes = [], defaults, onDismiss, onSaved }: {
  centreId: string;
  exam?: CentreExamRow;
  classes?: ClassRow[];
  defaults?: Pick<CentrePassRule, 'exam_format' | 'grade_scale'>;
  onDismiss: () => void;
  onSaved: (id: string) => void;
}) {
  const { t } = useTranslation();
  const scale = defaults?.grade_scale ?? 60;
  const [classId, setClassId] = useState('');
  const [type, setType] = useState<CentreExamRow['type']>('partial');
  const [title, setTitle] = useState(exam?.title ?? '');
  const [slot, setSlot] = useState(slotForm(exam ?? { date: isoDateFromToday(14) }));
  const [format, setFormat] = useState<ExamFormat>(defaults?.exam_format ?? 'goethe');
  const [max, setMax] = useState<MaxText>(maxText(format, scale));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cls = classes.find((c) => c.id === classId);
  const maxOk = EXAM_MODULES.every((m) => /^\d+$/.test(max[m]) && Number(max[m]) >= 1 && Number(max[m]) <= 1000);
  const ready = slotValid(slot) && (exam ? title.trim().length > 0 : !!cls && maxOk);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await saveCentreExam(centreId, exam
        ? { id: exam.id, title: title.trim(), ...slotInput(slot) }
        : {
            class_id: classId,
            type,
            title: title.trim() || `${t(`exams.type.${type}`)} ${levelLabel(t, cls?.level)}`,
            format,
            module_max: { lesen: Number(max.lesen), horen: Number(max.horen), schreiben: Number(max.schreiben), sprechen: Number(max.sprechen) },
            ...slotInput(slot),
          });
      onSaved(r.id);
    } catch (e) {
      setError(errorText(t, e));
      setBusy(false);
    }
  };

  return (
    <Portal>
      <Dialog visible onDismiss={() => { if (!busy) onDismiss(); }} testID="exam-form" style={{ maxWidth: 600, width: '92%', alignSelf: 'center' }}>
        <Dialog.Title>{t(exam ? 'exams.edit_exam' : 'exams.new_exam')}</Dialog.Title>
        <Dialog.ScrollArea style={{ maxHeight: 520 }}>
          <ScrollView contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
            {exam ? null : (
              <>
                <Picker testID="exam-class" label={t('common.class')} value={classId} onChange={setClassId} options={classes.map((c) => ({ value: c.id, label: withLevel(levelLabel(t, c.level), c.name) }))} />
                {classes.length === 0 ? <HelperText type="info">{t('exams.no_open_class')}</HelperText> : null}
                <SegmentedButtons
                  value={type}
                  onValueChange={(v) => setType(v as CentreExamRow['type'])}
                  buttons={EXAM_TYPES.map((v) => ({ value: v, label: t(`exams.type.${v}`), testID: `exam-type-${v}` }))}
                />
              </>
            )}
            <TextInput dense mode="outlined" testID="exam-title" label={t(exam ? 'exams.exam_title' : 'exams.exam_title_optional')} value={title} onChangeText={setTitle} />
            <SlotFields centreId={centreId} value={slot} onChange={setSlot} />
            {exam ? null : (
              <>
                <Text variant="labelMedium">{t('exams.format_label')}</Text>
                <SegmentedButtons
                  value={format}
                  onValueChange={(v) => {
                    setFormat(v as ExamFormat);
                    setMax(maxText(v as ExamFormat, scale));
                  }}
                  buttons={EXAM_FORMATS.map((v) => ({ value: v, label: t(`exams.format.${v}`), testID: `exam-format-${v}` }))}
                />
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
              </>
            )}
            {error ? <HelperText type="error" testID="exam-form-error">{error}</HelperText> : null}
          </ScrollView>
        </Dialog.ScrollArea>
        <Dialog.Actions>
          <Button disabled={busy} onPress={onDismiss}>{t('common.cancel')}</Button>
          <Button testID="exam-create" mode="contained" loading={busy} disabled={busy || !ready} onPress={() => void save()}>
            {t('common.save')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
