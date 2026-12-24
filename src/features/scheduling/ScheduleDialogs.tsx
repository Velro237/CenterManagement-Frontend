import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, TextInput } from 'react-native-paper';

import { canOverride, conflictsOf, listRooms, listTimeSlots, moveSession, saveClassSchedule, slotSchedule, type Conflict, type ScheduleResult } from '@/api/scheduling';
import type { ClassRow } from '@/api/types';
import { Row } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useRight } from '@/features/staff/useRights';
import { useAsync } from '@/lib/useAsync';
import { ConflictDialog } from './ConflictDialog';
import { RoomPicker } from './RoomPicker';
import { TeacherPicker } from './TeacherPicker';
import { errorText } from '@/lib/errors';
import { isIsoDate } from '@/lib/format';
import { DateInput } from '@/components/DateInput';

const timeRe = /^\d{2}:\d{2}$/;

/** Runs a scheduling write; on a conflict shows the dialog, and saving anyway repeats the write with the reason. */
function useGuardedSave(onSaved: () => void) {
  const { t } = useTranslation();
  const [conflicts, setConflicts] = useState<{ list: Conflict[]; can: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<((reason?: string) => Promise<ScheduleResult>) | null>(null);
  const run = async (fn: (reason?: string) => Promise<ScheduleResult>, reason?: string) => {
    setError(null);
    try {
      const r = await fn(reason);
      const c = conflictsOf(r);
      if (c) {
        setLast(() => fn);
        setConflicts({ list: c, can: canOverride(r) });
        return;
      }
      setConflicts(null);
      onSaved();
    } catch (e) {
      setError(errorText(t, e));
    }
  };
  const dialog = (
    <ConflictDialog conflicts={conflicts?.list ?? null} canOverride={conflicts?.can} onCancel={() => setConflicts(null)} onOverride={async (reason) => (last ? run(last, reason) : undefined)} />
  );
  return { run, error, dialog };
}

/** Staff: room, time slot and teacher of a course. Only future, unmarked sessions follow. */
export function ClassScheduleDialog({
  cls,
  visible,
  useSlots,
  onDismiss,
  onSaved,
}: {
  cls: ClassRow;
  visible: boolean;
  useSlots: boolean;
  onDismiss: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const slots = useAsync(() => listTimeSlots(cls.centre_id), [cls.centre_id], visible && useSlots);
  const [blocked, setBlocked] = useState(false);
  // each part of the dialog has its own release
  const canSchedule = useRight('schedule');
  const canAssign = useRight('teachers');
  const [room, setRoom] = useState(cls.room_id ?? '');
  const [slot, setSlot] = useState(cls.time_slot_id ?? '');
  const [teacher, setTeacher] = useState(cls.teacher_id ?? '');
  const chosenSlot = (slots.data ?? []).find((s) => s.id === slot);
  const g = useGuardedSave(onSaved);
  const save = (reason?: string) => saveClassSchedule(cls.id, { room_id: room || null, time_slot_id: slot || null, teacher_id: teacher || null }, reason);
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }} testID="schedule-dialog">
        <Dialog.Title>{t('sched.change_title')}</Dialog.Title>
        <Dialog.Content style={{ gap: 8 }}>
          {visible && canSchedule ? (
            <RoomPicker
              testID="schedule-room"
              centreId={cls.centre_id}
              classId={cls.id}
              schedule={chosenSlot ? slotSchedule(chosenSlot) : (cls.schedule ?? [])}
              start={cls.start_date}
              end={cls.end_date}
              value={room}
              onChange={setRoom}
            />
          ) : null}
          {canSchedule && useSlots && slots.data?.length ? (
            <Picker
              testID="schedule-slot"
              label={t('sched.slot')}
              value={slot}
              onChange={setSlot}
              options={[
                { value: '', label: t('sched.slot_keep') },
                ...(slots.data ?? []).map((s) => ({ value: s.id, label: `${s.name} · ${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)}` })),
              ]}
            />
          ) : null}
          {visible && canAssign ? (
            <TeacherPicker
              testID="schedule-teacher"
              centreId={cls.centre_id}
              classId={cls.id}
              schedule={chosenSlot ? slotSchedule(chosenSlot) : (cls.schedule ?? [])}
              start={cls.start_date}
              end={cls.end_date}
              value={teacher}
              onChange={setTeacher}
              onBlocked={setBlocked}
            />
          ) : null}
          <HelperText type={g.error ? 'error' : 'info'}>{g.error ?? t('sched.forward_hint')}</HelperText>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>{t('common.cancel')}</Button>
          <Button testID="schedule-save" disabled={blocked} onPress={() => g.run(save)}>
            {t('common.save')}
          </Button>
        </Dialog.Actions>
      </Dialog>
      {g.dialog}
    </Portal>
  );
}

/** Staff or the course teacher: move one session to another day, time or room. */
export function MoveSessionDialog({
  session,
  centreId,
  onDismiss,
  onSaved,
}: {
  session: { id: string; date: string; start_time: string; end_time: string } | null;
  centreId: string;
  onDismiss: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Portal>
      <Dialog visible={!!session} onDismiss={onDismiss} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }} testID="move-dialog">
        {session ? <MoveBody key={session.id} session={session} centreId={centreId} onDismiss={onDismiss} onSaved={onSaved} t={t} /> : null}
      </Dialog>
    </Portal>
  );
}

function MoveBody({
  session,
  centreId,
  onDismiss,
  onSaved,
  t,
}: {
  session: { id: string; date: string; start_time: string; end_time: string };
  centreId: string;
  onDismiss: () => void;
  onSaved: () => void;
  t: (k: string) => string;
}) {
  const rooms = useAsync(() => listRooms(centreId), [centreId]);
  const [date, setDate] = useState(session.date);
  const [start, setStart] = useState(session.start_time.slice(0, 5));
  const [end, setEnd] = useState(session.end_time.slice(0, 5));
  const [room, setRoom] = useState('');
  const g = useGuardedSave(onSaved);
  const valid = isIsoDate(date) && timeRe.test(start) && timeRe.test(end) && end > start;
  return (
    <>
      <Dialog.Title>{t('sched.move_title')}</Dialog.Title>
      <Dialog.Content style={{ gap: 8 }}>
        <DateInput dense mode="outlined" label={t('common.date')} value={date} onChangeText={setDate} testID="move-date" />
        <Row>
          <TextInput dense mode="outlined" style={{ flex: 1 }} label={t('planning.start')} value={start} onChangeText={setStart} testID="move-start" />
          <TextInput dense mode="outlined" style={{ flex: 1 }} label={t('planning.end')} value={end} onChangeText={setEnd} testID="move-end" />
        </Row>
        <Picker
          testID="move-room"
          label={t('classes.room')}
          value={room}
          onChange={setRoom}
          options={[{ value: '', label: t('sched.room_keep') }, ...(rooms.data ?? []).map((r) => ({ value: r.id, label: r.name }))]}
        />
        {g.error ? <HelperText type="error">{g.error}</HelperText> : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>{t('common.cancel')}</Button>
        <Button testID="move-save" disabled={!valid} onPress={() => g.run((reason) => moveSession(session.id, date, start, end, room || null, reason))}>
          {t('common.save')}
        </Button>
      </Dialog.Actions>
      {g.dialog}
    </>
  );
}
