import React, { useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import type { Conflict } from '@/api/scheduling';
import { errorText } from '@/lib/errors';

export function conflictLine(t: TFunction, c: Conflict): string {
  if (c.type === 'room') return t('sched.conflict_room', { room: c.room ?? '', class: c.class_name ?? '' });
  if (c.type === 'teacher') return t('sched.conflict_teacher', { teacher: c.teacher ?? '', class: c.class_name ?? '' });
  if (c.type === 'unavailable') return t('sched.conflict_unavailable', { teacher: c.teacher ?? '' });
  if (c.type === 'absent') return t('sched.conflict_absent', { teacher: c.teacher ?? '' });
  return t('sched.conflict_capacity', { room: c.room ?? '', capacity: c.capacity ?? 0, students: c.students ?? 0 });
}

/** Shows what blocks a schedule change; saving anyway needs a reason (logged with the change). */
export function ConflictDialog({
  conflicts,
  onCancel,
  onOverride,
}: {
  conflicts: Conflict[] | null;
  onCancel: () => void;
  onOverride: (reason: string) => Promise<void>;
}) {
  return (
    <Portal>
      <Dialog visible={!!conflicts} onDismiss={onCancel} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }} testID="conflict-dialog">
        {conflicts ? <ConflictBody key={JSON.stringify(conflicts)} conflicts={conflicts} onCancel={onCancel} onOverride={onOverride} /> : null}
      </Dialog>
    </Portal>
  );
}

function ConflictBody({ conflicts, onCancel, onOverride }: { conflicts: Conflict[]; onCancel: () => void; onOverride: (reason: string) => Promise<void> }) {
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
        <TextInput mode="outlined" dense label={t('sched.reason')} value={reason} onChangeText={setReason} testID="conflict-reason" style={{ marginTop: 12 }} />
        <HelperText type={error ? 'error' : 'info'}>{error ?? t('sched.reason_hint')}</HelperText>
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onCancel}>{t('common.cancel')}</Button>
        <Button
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
        </Button>
      </Dialog.Actions>
    </>
  );
}
