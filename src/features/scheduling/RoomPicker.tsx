import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Button, HelperText } from 'react-native-paper';

import { weekdayShort } from '@/api/classes';
import { roomOptions, type RoomOption } from '@/api/scheduling';
import type { ScheduleSlot } from '@/api/types';
import { Picker } from '@/features/common/Picker';
import { useAsync } from '@/lib/useAsync';

const timeRe = /^\d{2}:\d{2}$/;

/** "Lun 08:00-10:00, Mer 08:00-10:00" */
function slotsText(slots: ScheduleSlot[]): string {
  return slots.map((s) => `${weekdayShort(s.weekday)} ${s.start}-${s.end}`).join(', ');
}

/** One line under a room: free, too small, or which course already uses it at these times. */
export function roomStateText(t: TFunction, r: RoomOption): string {
  if (r.state === 'busy')
    return r.busy_with.map((b) => t('rooms.busy_with', { class: b.class_name, slots: slotsText(b.slots) })).join(' · ');
  if (r.state === 'too_small') return t('rooms.too_small', { capacity: r.capacity, students: r.students });
  return t('rooms.free');
}

/**
 * Room of a course, chosen from the centre's room list. Shows for the given weekly schedule and dates
 * which rooms are free, busy (with which course) or too small. A busy room can still be picked: saving then
 * shows the conflict dialog (override with a reason).
 */
export function RoomPicker({
  centreId,
  classId,
  schedule,
  start,
  end,
  expected,
  value,
  onChange,
  canManage,
  testID = 'class-room',
}: {
  centreId: string;
  classId?: string | null;
  schedule: ScheduleSlot[];
  start?: string | null;
  end?: string | null;
  expected?: number | null;
  value: string;
  onChange: (id: string) => void;
  canManage?: boolean;
  testID?: string;
}) {
  const { t } = useTranslation();
  const valid = schedule.filter((s) => timeRe.test(s.start) && timeRe.test(s.end) && s.end > s.start);
  // wait until typing stops before asking the server again
  const key = JSON.stringify([classId ?? null, valid, start ?? null, end ?? null, expected ?? null]);
  const [debounced, setDebounced] = useState(key);
  useEffect(() => {
    const h = setTimeout(() => setDebounced(key), 300);
    return () => clearTimeout(h);
  }, [key]);
  const opts = useAsync(
    () => roomOptions(centreId, { classId, schedule: valid, start: start || null, end: end || null, expected }),
    [centreId, debounced],
    !!centreId,
  );
  const rooms = opts.data ?? [];
  const current = rooms.find((r) => r.id === value);
  const free = rooms.filter((r) => r.state === 'free').length;
  return (
    <>
      <Picker
        testID={testID}
        label={t('classes.room')}
        value={value}
        onChange={onChange}
        options={[
          { value: '', label: t('rooms.none') },
          ...rooms.map((r) => ({
            value: r.id,
            label: `${r.state === 'free' ? '✓' : '⚠'} ${r.name}${r.capacity ? ` · ${t('sched.capacity_n', { count: r.capacity })}` : ''}`,
            description: roomStateText(t, r),
          })),
        ]}
      />
      {opts.data && rooms.length === 0 ? (
        <>
          <HelperText type="info" testID={`${testID}-empty`}>
            {t('rooms.empty_hint')}
          </HelperText>
          {canManage ? (
            <Button icon="door" mode="text" style={{ alignSelf: 'flex-start' }} testID={`${testID}-manage`} onPress={() => router.push('/rooms')}>
              {t('rooms.manage')}
            </Button>
          ) : null}
        </>
      ) : current && current.state !== 'free' ? (
        <HelperText type="error" testID={`${testID}-warning`}>
          {roomStateText(t, current)}
        </HelperText>
      ) : rooms.length > 0 ? (
        <HelperText type="info" testID={`${testID}-hint`}>
          {current ? t('rooms.free') : t('rooms.free_count', { count: free, total: rooms.length })}
        </HelperText>
      ) : null}
    </>
  );
}
