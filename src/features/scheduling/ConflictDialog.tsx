import React, { useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { weekdayShort } from '@/api/classes';
import { type Conflict, groupSlots } from '@/api/scheduling';
import type { ScheduleSlot } from '@/api/types';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';

/** "Mo–Fr 08:00–10:30, Sa 09:00–12:00": equal times together, days in a row as a range. */
export function slotsText(slots: ScheduleSlot[]): string {
  const day = (d: number) => weekdayShort(d) ?? String(d);
  return groupSlots(slots)
    .map(({ days, start, end }) => {
      const inRow = days.length > 2 && days[days.length - 1] - days[0] === days.length - 1;
      return `${inRow ? `${day(days[0])}–${day(days[days.length - 1])}` : days.map(day).join('/')} ${start}–${end}`;
    })
    .join(', ');
}

/** When the conflict happens: "Mar 08:00–10:30, Jeu 08:00–10:30" (course) or "21/12/2026 08:00–10:30" (session). */
export function conflictWhen(c: Conflict): string {
  if (c.slots?.length) return slotsText(c.slots);
  if (c.date) return [formatDate(c.date), c.start && c.end ? `${c.start}–${c.end}` : null].filter(Boolean).join(' ');
  return '';
}

export function conflictLine(t: TFunction, c: Conflict): string {
  const when = conflictWhen(c);
  const line =
    c.type === 'room'
      ? t('sched.conflict_room', { room: c.room ?? '', class: c.class_name ?? '' })
      : c.type === 'teacher'
        ? t('sched.conflict_teacher', { teacher: c.teacher ?? '', class: [c.class_name, c.centre].filter(Boolean).join(' · ') })
        : c.type === 'unavailable'
          ? t('sched.conflict_unavailable', { teacher: c.teacher ?? '' })
          : c.type === 'absent'
            ? t('sched.conflict_absent', { teacher: c.teacher ?? '' })
            : t('sched.conflict_capacity', { room: c.room ?? '', capacity: c.capacity ?? 0, students: c.students ?? 0 });
  return when ? `${line} : ${when}` : line;
}

/** Shows what blocks a schedule change; saving anyway needs a reason (logged with the change). */
export function ConflictDialog({
  conflicts,
  onCancel,
  onOverride,
  canOverride = true,
}: {
  conflicts: Conflict[] | null;
  /** false: nothing can be saved here (double booking, or not the owner); the dialog only explains */
  canOverride?: boolean;
  onCancel: () => void;
  onOverride: (reason: string) => Promise<void>;
}) {
  return (
    <Portal>
      <Dialog visible={!!conflicts} onDismiss={onCancel} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }} testID="conflict-dialog">
        {conflicts ? <ConflictBody key={JSON.stringify(conflicts)} conflicts={conflicts} onCancel={onCancel} onOverride={onOverride} canOverride={canOverride} /> : null}
      </Dialog>
    </Portal>
  );
}

function ConflictBody({ conflicts, onCancel, onOverride, canOverride }: { canOverride: boolean; conflicts: Conflict[]; onCancel: () => void; onOverride: (reason: string) => Promise<void> }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Dialog.Title>{t('sched.conflict_title')}</Dialog.Title>
      <Dialog.Content>
        {conflicts.map((c, i) => (
          <Text key={i} testID={`conflict-${c.type}`}>
            • {conflictLine(t, c)}
          </Text>
        ))}
        {conflicts.some((c) => c.type === 'unavailable' || c.type === 'absent') ? (
          <HelperText type="info" testID="conflict-substitute-hint">
            {t('sched.substitute_hint')}
          </HelperText>
        ) : null}
        {canOverride ? (
          <>
            <TextInput mode="outlined" dense label={t('sched.reason')} value={reason} onChangeText={setReason} testID="conflict-reason" style={{ marginTop: 12 }} />
            <HelperText type={error ? 'error' : 'info'}>{error ?? t('sched.reason_hint')}</HelperText>
          </>
        ) : (
          <HelperText type="error" testID="conflict-blocked">
            {conflicts.some((c) => c.type === 'room' || c.type === 'teacher' || c.type === 'absent') ? t('sched.conflict_blocked') : t('sched.conflict_owner')}
          </HelperText>
        )}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onCancel} testID="conflict-close">{canOverride ? t('common.cancel') : t('sched.conflict_change')}</Button>
        {canOverride ? <Button
          testID="conflict-override"
          disabled={reason.trim().length < 3 || busy}
          onPress={async () => {
            setBusy(true);
            setError(null);
            try {
              await onOverride(reason.trim());
            } catch (e) {
              setError(errorText(t, e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t('sched.override')}
        </Button> : null}
      </Dialog.Actions>
    </>
  );
}
