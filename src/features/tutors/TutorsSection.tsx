import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Chip, Dialog, HelperText, Portal, TextInput } from 'react-native-paper';

import { assignTutor, classTutors, schedulePractice, unassignTutor } from '@/api/tutors';
import { Row, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { isoDateFromToday } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';
import { DateInput } from '@/components/DateInput';

/** Class page: assigned tutors (staff assign/remove) and "plan a practice session" (staff and class teacher). */
export function TutorsSection({ classId, canAssign, onChanged }: { classId: string; canAssign: boolean; onChanged: () => void }) {
  const { t } = useTranslation();
  const state = useAsync(() => classTutors(classId), [classId]);
  const [pick, setPick] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ date: isoDateFromToday(1), start: '15:00', end: '16:30', tutor: '', topic: '' });
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const d = state.data;
  if (!d?.enabled) return null;
  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await state.reload();
      return true;
    } catch (e) {
      setError(errorText(t, e));
      return false;
    }
  };
  return (
    <>
      <SectionTitle
        right={
          <Button compact icon="calendar-plus" testID="practice-plan" onPress={() => setOpen(true)}>
            {t('tutor.plan')}
          </Button>
        }
      >
        {t('tutor.tutors')}
      </SectionTitle>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {d.tutors.map((x) => (
          <Chip key={x.tutor_id} testID={`tutor-chip-${x.tutor_id}`} icon="account-voice" onClose={canAssign ? () => void run(() => unassignTutor(classId, x.tutor_id)) : undefined}>
            {x.full_name}
          </Chip>
        ))}
      </Row>
      {canAssign && d.available?.length ? (
        <Row>
          <Picker testID="tutor-pick" label={t('tutor.assign')} value={pick} options={d.available.map((x) => ({ value: x.tutor_id, label: x.full_name }))} onChange={setPick} />
          <Button testID="tutor-assign" disabled={!pick} onPress={() => void run(() => assignTutor(classId, pick)).then(() => setPick(''))}>
            {t('common.add')}
          </Button>
        </Row>
      ) : null}
      {info ? <HelperText type="info" testID="practice-planned">{info}</HelperText> : null}
      {error && !open ? <HelperText type="error">{error}</HelperText> : null}
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Title>{t('tutor.plan')}</Dialog.Title>
          <Dialog.Content style={{ gap: 6 }}>
            <DateInput testID="practice-date" label={t('common.date')} value={form.date} onChangeText={(v) => setForm({ ...form, date: v })} />
            <Row>
              <TextInput style={{ flex: 1 }} testID="practice-start" label={t('tutor.start')} value={form.start} onChangeText={(v) => setForm({ ...form, start: v })} />
              <TextInput style={{ flex: 1 }} testID="practice-end" label={t('tutor.end')} value={form.end} onChangeText={(v) => setForm({ ...form, end: v })} />
            </Row>
            <Picker
              testID="practice-tutor"
              label={t('tutor.tutor')}
              value={form.tutor}
              options={d.tutors.map((x) => ({ value: x.tutor_id, label: x.full_name }))}
              onChange={(v) => setForm({ ...form, tutor: v })}
            />
            <TextInput testID="practice-topic" label={t('tutor.topic')} value={form.topic} onChangeText={(v) => setForm({ ...form, topic: v })} />
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button
              testID="practice-plan-save"
              disabled={!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || !/^\d{1,2}:\d{2}$/.test(form.start) || !/^\d{1,2}:\d{2}$/.test(form.end)}
              onPress={async () => {
                const ok = await run(() => schedulePractice(classId, form.date, form.start, form.end, form.tutor || null, form.topic.trim() || null));
                if (ok) {
                  setOpen(false);
                  setInfo(t('tutor.planned'));
                  onChanged();
                }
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
