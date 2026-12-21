import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, Text } from 'react-native-paper';

import { listClasses } from '@/api/classes';
import { assignClassTeacher, conflictsOf } from '@/api/scheduling';
import { AsyncView } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { conflictLine } from '@/features/scheduling/ConflictDialog';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { timingOf } from '@/lib/filters';
import { useAsync } from '@/lib/useAsync';

export function AssignTeacher({ centreId, teacherId, onSaved }: { centreId: string; teacherId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [classId, setClassId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const state = useAsync(() => listClasses(centreId), [centreId, open], open);
  const classes = (state.data ?? []).filter((c) => c.teacher_id !== teacherId && c.status !== 'finished' && timingOf(c.start_date, c.end_date) !== 'past');
  const selected = classes.find((c) => c.id === classId);

  async function assign() {
    if (!selected || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await assignClassTeacher(selected.id, teacherId, selected.teacher_id);
      const conflicts = conflictsOf(result);
      if (conflicts) {
        setError(conflicts.map((c) => conflictLine(t, c)).join('\n'));
        return;
      }
      setOpen(false);
      onSaved();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button icon="plus" compact testID="staff-assign-class" onPress={() => { setClassId(''); setError(''); setOpen(true); }}>
        {t('staff.assign_class')}
      </Button>
      <Portal>
        <Dialog visible={open} onDismiss={() => { if (!busy) setOpen(false); }} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
          <Dialog.Title>{t('staff.assign_class')}</Dialog.Title>
          <Dialog.Content>
            <AsyncView state={state}>
              {() => classes.length ? (
                <Picker
                  label={t('sched.pick_class')}
                  testID="staff-assign-picker"
                  value={classId}
                  onChange={(v) => { setClassId(v); setError(''); }}
                  options={classes.map((c) => ({ value: c.id, label: `${c.name} · ${formatDate(c.start_date)}` }))}
                />
              ) : <Text>{t('staff.no_assignable_classes')}</Text>}
            </AsyncView>
            {selected?.teacher?.full_name ? <HelperText type="info">{t('staff.replace_teacher', { name: selected.teacher.full_name })}</HelperText> : null}
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={busy} onPress={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button disabled={!selected || busy || state.loading} loading={busy} onPress={assign}>{t('common.save')}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
