import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, TextInput } from 'react-native-paper';

import { listClasses } from '@/api/classes';
import { addPlannedSession, conflictsOf } from '@/api/scheduling';
import { DateInput } from '@/components/DateInput';
import { Row } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { conflictLine } from '@/features/scheduling/ConflictDialog';
import { useRight } from '@/features/staff/useRights';
import { errorText } from '@/lib/errors';
import { formatDate, isIsoDate, isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

const timetableTime = /^([01]\d|2[0-3]):[0-5]\d$/;

function nextTimetableHour(time: string): string {
  const hour = Number(time.slice(0, 2));
  return hour >= 23 ? '23:59' : String(hour + 1).padStart(2, '0') + ':00';
}

export function AddTimetableEntry({ centreId, initialDate, initialTime, room, teacher, onClose, onSaved }: {
  centreId: string;
  initialDate: string;
  initialTime: string;
  room: string;
  teacher: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const canCreate = useRight('classes');
  const classes = useAsync(() => listClasses(centreId), [centreId]);
  const [date, setDate] = useState(initialDate);
  const [start, setStart] = useState(initialTime);
  const [end, setEnd] = useState(() => nextTimetableHour(initialTime));
  const [classId, setClassId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dateValid = isIsoDate(date) && date >= isoDate();
  const timeValid = timetableTime.test(start) && timetableTime.test(end) && start < end;
  const options = (classes.data ?? [])
    .filter((c) => c.status !== 'finished' && c.start_date <= date && (!c.end_date || c.end_date >= date) && (!teacher || c.teacher_id === teacher))
    .map((c) => ({ value: c.id, label: c.name, description: [c.teacher?.full_name, c.room].filter(Boolean).join(' · ') }));

  async function save() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await addPlannedSession(classId, date, start, end, room);
      const conflicts = conflictsOf(result);
      if (conflicts) {
        setError(conflicts.map((c) => conflictLine(t, c)).join('\n'));
        return;
      }
      onSaved();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Portal>
      <Dialog visible onDismiss={() => { if (!busy) onClose(); }} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }} testID="timetable-add-dialog">
        <Dialog.Title>{t('sched.add_session')} · {formatDate(isIsoDate(date) ? date : initialDate)}</Dialog.Title>
        <Dialog.Content style={{ gap: 8 }}>
          <DateInput mode="outlined" dense label={t('common.date')} value={date} testID="timetable-add-date" onChangeText={(v) => { setDate(v); setClassId(''); }} />
          <Row>
            <TextInput mode="outlined" dense style={{ flex: 1 }} label={t('planning.start')} value={start} onChangeText={setStart} testID="timetable-add-start" />
            <TextInput mode="outlined" dense style={{ flex: 1 }} label={t('planning.end')} value={end} onChangeText={setEnd} testID="timetable-add-end" />
          </Row>
          <Picker label={t('sched.pick_class')} value={classId} onChange={setClassId} options={options} testID="timetable-add-class" />
          {classes.error || error ? (
            <HelperText type="error">{error || errorText(t, classes.error)}</HelperText>
          ) : !classes.loading && options.length === 0 ? (
            <HelperText type="info">{t('staff.no_assignable_classes')}</HelperText>
          ) : null}
        </Dialog.Content>
        <Dialog.Actions style={{ flexWrap: 'wrap' }}>
          <Button disabled={busy} onPress={onClose}>{t('common.cancel')}</Button>
          {canCreate ? <Button disabled={busy || !dateValid || !timeValid} onPress={() => {
            onClose();
            router.push({ pathname: '/class/new', params: { start: date, time: start, end, room, teacher } });
          }}>{t('classes.new')}</Button> : null}
          <Button mode="contained" disabled={busy || !dateValid || !timeValid || !options.some((c) => c.value === classId)}
            loading={busy} onPress={save} testID="timetable-add-save">{t('common.save')}</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
