import React from 'react';
import { useTranslation } from 'react-i18next';
import { HelperText, TextInput } from 'react-native-paper';

import type { ExamSlot } from '@/api/centreExams';
import { listRooms } from '@/api/scheduling';
import { DateInput } from '@/components/DateInput';
import { Row } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { isIsoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

export interface SlotForm {
  date: string;
  start: string;
  end: string;
  roomId: string;
  room: string;
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const hhmm = (v: string | null | undefined) => (v ?? '').slice(0, 5);

export const slotForm = (e: { date: string; start_time?: string | null; end_time?: string | null; room_id?: string | null; room?: string | null }): SlotForm => ({
  date: e.date,
  start: hhmm(e.start_time),
  end: hhmm(e.end_time),
  roomId: e.room_id ?? '',
  room: e.room ?? '',
});

/** Times are optional; when given they are HH:MM and the end is after the start. */
export function slotValid(f: SlotForm): boolean {
  if (!isIsoDate(f.date)) return false;
  if (!f.start) return !f.end;
  return TIME.test(f.start) && (!f.end || (TIME.test(f.end) && f.end > f.start));
}

export const slotInput = (f: SlotForm): ExamSlot => ({
  date: f.date,
  start_time: f.start || null,
  end_time: f.end || null,
  room_id: f.roomId || null,
  room: f.roomId ? null : f.room.trim() || null,
});

/** Date, time and room of an exam: rooms of the centre when it has any, else a free text. */
export function SlotFields({ centreId, value, onChange }: { centreId: string; value: SlotForm; onChange: (v: SlotForm) => void }) {
  const { t } = useTranslation();
  const rooms = useAsync(() => listRooms(centreId), [centreId]);
  const set = (p: Partial<SlotForm>) => onChange({ ...value, ...p });
  const timesOk = slotValid({ ...value, date: '2000-01-01' });
  return (
    <>
      <DateInput dense mode="outlined" testID="exam-date" label={t('exams.date')} value={value.date} onChangeText={(date) => set({ date })} />
      <Row>
        <TextInput dense mode="outlined" style={{ flex: 1 }} testID="exam-start" placeholder="09:00" label={t('planning.start')} value={value.start} onChangeText={(start) => set({ start: start.trim() })} />
        <TextInput dense mode="outlined" style={{ flex: 1 }} testID="exam-end" placeholder="11:00" label={t('planning.end')} value={value.end} onChangeText={(end) => set({ end: end.trim() })} />
      </Row>
      {timesOk ? null : <HelperText type="error">{t('exams.time_invalid')}</HelperText>}
      {rooms.data?.length ? (
        <Picker
          testID="exam-room"
          label={t('classes.room')}
          value={value.roomId}
          onChange={(roomId) => set({ roomId, room: '' })}
          options={[{ value: '', label: value.room && !value.roomId ? value.room : t('exams.no_room') }, ...rooms.data.map((r) => ({ value: r.id, label: r.name }))]}
        />
      ) : (
        <TextInput dense mode="outlined" testID="exam-room-text" label={t('classes.room')} value={value.room} onChangeText={(room) => set({ room })} />
      )}
    </>
  );
}
