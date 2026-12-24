import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, SegmentedButtons, Text } from 'react-native-paper';

import { listClasses } from '@/api/classes';
import { assignClassTeacher, canOverride, type Conflict, conflictsOf } from '@/api/scheduling';
import { setSubstitute } from '@/api/teaching';
import { DateInput } from '@/components/DateInput';
import { AsyncView, Row } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { ConflictDialog } from '@/features/scheduling/ConflictDialog';
import { errorText } from '@/lib/errors';
import { formatDate, parseDateInput } from '@/lib/format';
import { timingOf } from '@/lib/filters';
import { useAsync } from '@/lib/useAsync';

type TeachingRole = 'main' | 'substitute';

/**
 * Staff file: give this teacher a course. A course has one class teacher, so for a course that already has one the
 * substitution is proposed; taking over the course is a choice of its own that names who is replaced.
 */
export function AssignTeacher({ centreId, teacherId, onSaved }: { centreId: string; teacherId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [classId, setClassId] = useState('');
  const [as, setAs] = useState<TeachingRole>('main');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflicts, setConflicts] = useState<{ list: Conflict[]; can: boolean } | null>(null);
  const state = useAsync(() => listClasses(centreId), [centreId, open], open);
  const classes = (state.data ?? []).filter((c) => c.teacher_id !== teacherId && c.status !== 'finished' && timingOf(c.start_date, c.end_date) !== 'past');
  const selected = classes.find((c) => c.id === classId);
  const fromIso = from.trim() ? parseDateInput(from) : null;
  const toIso = to.trim() ? parseDateInput(to) : null;
  const dateError = (from.trim() && !fromIso) || (to.trim() && !toIso) ? t('errors.date') : fromIso && toIso && toIso < fromIso ? t('planning.to_before_from') : null;

  async function assign(reason?: string) {
    if (!selected || busy) return;
    setBusy(true);
    setError('');
    try {
      if (as === 'main') {
        const r = await assignClassTeacher(selected.id, teacherId, selected.teacher_id, reason);
        const list = conflictsOf(r);
        if (list) return setConflicts({ list, can: canOverride(r) });
      } else {
        const r = await setSubstitute(selected.id, teacherId, { from: fromIso, to: toIso, reason });
        if (r.conflicts?.length && !r.saved) return setConflicts({ list: r.conflicts, can: canOverride(r) });
        if (!r.sessions) return setError(t('substitute.sessions', { count: 0 }));
      }
      setConflicts(null);
      setOpen(false);
      onSaved();
    } catch (e) {
      setConflicts(null);
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button icon="plus" compact testID="staff-assign-class" onPress={() => { setClassId(''); setAs('main'); setFrom(''); setTo(''); setError(''); setOpen(true); }}>
        {t('staff.assign_class')}
      </Button>
      <Portal>
        <Dialog visible={open} onDismiss={() => { if (!busy) setOpen(false); }} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
          <Dialog.Title>{t('staff.assign_class')}</Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            <AsyncView state={state}>
              {() => classes.length ? (
                <Picker
                  label={t('sched.pick_class')}
                  testID="staff-assign-picker"
                  value={classId}
                  onChange={(v) => { setClassId(v); setAs(classes.find((c) => c.id === v)?.teacher_id ? 'substitute' : 'main'); setError(''); }}
                  options={classes.map((c) => ({
                    value: c.id,
                    label: `${c.name} · ${formatDate(c.start_date)}`,
                    description: `${t('teachers.main')}: ${c.teacher?.full_name ?? t('teachers.nobody')}`,
                  }))}
                />
              ) : <Text>{t('staff.no_assignable_classes')}</Text>}
            </AsyncView>
            {selected ? (
              <SegmentedButtons
                value={as}
                onValueChange={(v) => { setAs(v as TeachingRole); setError(''); }}
                buttons={[
                  { value: 'main', label: t('teachers.role.main'), testID: 'assign-as-main' },
                  { value: 'substitute', label: t('teachers.role.substitute'), testID: 'assign-as-substitute', disabled: !selected.teacher_id },
                ]}
              />
            ) : null}
            {selected && as === 'substitute' ? (
              <>
                <Row>
                  <DateInput dense mode="outlined" style={{ flex: 1, minWidth: 130 }} label={t('substitute.from')} value={from} onChangeText={setFrom} testID="assign-from" />
                  <DateInput dense mode="outlined" style={{ flex: 1, minWidth: 130 }} label={t('substitute.to')} value={to} onChangeText={setTo} testID="assign-to" />
                </Row>
                <HelperText type={dateError ? 'error' : 'info'}>{dateError ?? t('teachers.substitute_hint', { name: selected.teacher?.full_name ?? '' })}</HelperText>
              </>
            ) : null}
            {selected && as === 'main' ? <HelperText type="info">{selected.teacher?.full_name ? t('teachers.replace_hint', { name: selected.teacher.full_name }) : t('teachers.main_hint')}</HelperText> : null}
            {error ? <HelperText type="error" testID="staff-assign-error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={busy} onPress={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button testID="staff-assign-save" disabled={!selected || busy || state.loading || (as === 'substitute' && !!dateError)} loading={busy} onPress={() => void assign()}>
              {as === 'main' && selected?.teacher_id ? t('teachers.replace') : t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      <ConflictDialog conflicts={conflicts?.list ?? null} canOverride={conflicts?.can} onCancel={() => setConflicts(null)} onOverride={assign} />
    </>
  );
}
