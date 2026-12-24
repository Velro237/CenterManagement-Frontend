import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { Button, Checkbox, Dialog, HelperText, Portal, Text } from 'react-native-paper';

import { planExamRetake, retakeCandidates, retakeModules, type ExamOverview } from '@/api/centreExams';
import { EXAM_MODULES } from '@/api/teacher';
import { errorText } from '@/lib/errors';
import { isoDateFromToday } from '@/lib/format';
import { SlotFields, slotForm, slotInput, slotValid } from './SlotFields';

/** Plan a retake for students who failed (their open modules) or missed the exam. Mount it only while it is open. */
export function RetakeDialog({ data, onDismiss, onSaved }: { data: ExamOverview; onDismiss: () => void; onSaved: (id: string) => void }) {
  const { t } = useTranslation();
  const { exam, rule } = data;
  const candidates = retakeCandidates(data.students);
  // failed students are preselected; a missing result can also mean that it was not entered yet
  const [picked, setPicked] = useState(() => new Set(candidates.filter((s) => s.next === 'retake').map((s) => s.student_id)));
  const [slot, setSlot] = useState(slotForm({ date: isoDateFromToday(14), room_id: exam.room_id, room: exam.room }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggle = (id: string) => {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  };
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const base = exam.title ?? t(`exams.type.${exam.type}`);
      const title = exam.retake_of ? base : `${base} · ${t('exams.retake')}`;
      onSaved((await planExamRetake(exam.id, { title, ...slotInput(slot) }, [...picked])).id);
    } catch (e) {
      setError(errorText(t, e));
      setBusy(false);
    }
  };
  return (
    <Portal>
      <Dialog visible onDismiss={() => { if (!busy) onDismiss(); }} testID="retake-form" style={{ maxWidth: 600, width: '92%', alignSelf: 'center' }}>
        <Dialog.Title>{t('exams.plan_retake')}</Dialog.Title>
        <Dialog.ScrollArea style={{ maxHeight: 520 }}>
          <ScrollView contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
            <Text variant="bodySmall">{t(`exams.scope_hint.${rule.retake_scope}`)}</Text>
            <SlotFields centreId={exam.centre_id} value={slot} onChange={setSlot} />
            <Text variant="labelLarge">{t('exams.retake_students')}</Text>
            {candidates.map((s) => (
              <Checkbox.Item
                key={s.student_id}
                testID={`retake-student-${s.student_id}`}
                label={`${s.full_name} · ${s.next === 'missed' ? t('exams.next.missed') : retakeModules(s, rule.retake_scope, EXAM_MODULES).map((m) => t(`exams.module.${m}`)).join(', ')}`}
                labelVariant="bodyMedium"
                status={picked.has(s.student_id) ? 'checked' : 'unchecked'}
                onPress={() => toggle(s.student_id)}
              />
            ))}
            {error ? <HelperText type="error" testID="retake-error">{error}</HelperText> : null}
          </ScrollView>
        </Dialog.ScrollArea>
        <Dialog.Actions>
          <Button disabled={busy} onPress={onDismiss}>{t('common.cancel')}</Button>
          <Button testID="retake-save" mode="contained" loading={busy} disabled={busy || !slotValid(slot) || picked.size === 0} onPress={() => void save()}>
            {t('exams.plan_retake')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
