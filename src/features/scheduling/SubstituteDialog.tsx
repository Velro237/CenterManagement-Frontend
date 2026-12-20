import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Chip, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { listTeachers, weekdayShort } from '@/api/classes';
import type { Conflict } from '@/api/scheduling';
import { setSubstitute } from '@/api/teaching';
import { Row } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { errorText } from '@/lib/errors';
import { parseDateInput } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { ConflictDialog } from './ConflictDialog';

/**
 * Staff: another teacher gives some lessons of the course (e.g. only Tue/Thu, or a date range);
 * the class teacher stays in charge of the course. "No substitute" gives the lessons back.
 */
export function SubstituteDialog({
  classId,
  centreId,
  classTeacherId,
  visible,
  onDismiss,
  onSaved,
}: {
  classId: string;
  centreId: string;
  classTeacherId: string | null;
  visible: boolean;
  onDismiss: () => void;
  onSaved: (n: number) => void;
}) {
  const { t } = useTranslation();
  const teachers = useAsync(() => listTeachers(centreId), [centreId], visible);
  const [teacher, setTeacher] = useState('');
  const [days, setDays] = useState<number[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [conflicts, setConflicts] = useState<Conflict[] | null>(null);
  const fromIso = from.trim() ? parseDateInput(from) : null;
  const toIso = to.trim() ? parseDateInput(to) : null;
  const dateError = (from.trim() && !fromIso) || (to.trim() && !toIso) ? t('errors.date') : fromIso && toIso && toIso < fromIso ? t('planning.to_before_from') : null;

  const run = async (reason?: string) => {
    setError(null);
    setBusy(true);
    try {
      const r = await setSubstitute(classId, teacher || null, { weekdays: days, from: fromIso, to: toIso, reason });
      if (r.conflicts?.length && !r.saved) {
        setConflicts(r.conflicts);
        return;
      }
      setConflicts(null);
      onSaved(r.sessions);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }} testID="substitute-dialog">
        <Dialog.Title>{t('substitute.title')}</Dialog.Title>
        <Dialog.Content style={{ gap: 8 }}>
          <Text variant="bodySmall">{t('substitute.hint')}</Text>
          <Picker
            testID="sub-teacher"
            label={t('substitute.teacher')}
            value={teacher}
            onChange={setTeacher}
            options={[
              { value: '', label: t('substitute.none') },
              ...(teachers.data ?? []).filter((p) => p.id !== classTeacherId).map((p) => ({ value: p.id, label: p.full_name })),
            ]}
          />
          <Text variant="labelMedium">{t('substitute.days')}</Text>
          <Row>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <Chip
                key={d}
                compact
                testID={`sub-day-${d}`}
                selected={days.includes(d)}
                onPress={() => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()))}
              >
                {weekdayShort(d)}
              </Chip>
            ))}
          </Row>
          <Text variant="bodySmall">{days.length ? t('substitute.days_some') : t('substitute.days_all')}</Text>
          <Row>
            <TextInput dense mode="outlined" style={{ flex: 1, minWidth: 130 }} label={t('substitute.from')} value={from} onChangeText={setFrom} testID="sub-from" placeholder={t('common.date_dmy')} />
            <TextInput dense mode="outlined" style={{ flex: 1, minWidth: 130 }} label={t('substitute.to')} value={to} onChangeText={setTo} testID="sub-to" placeholder={t('common.date_dmy')} />
          </Row>
          {dateError ? (
            <HelperText type="error" testID="sub-date-error">
              {dateError}
            </HelperText>
          ) : null}
          {error ? (
            <HelperText type="error" testID="sub-error">
              {error}
            </HelperText>
          ) : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>{t('common.cancel')}</Button>
          <Button testID="sub-save" disabled={busy || !!dateError} loading={busy} onPress={() => void run()}>
            {t('common.save')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
    <ConflictDialog conflicts={conflicts} onCancel={() => setConflicts(null)} onOverride={(reason) => run(reason)} />
    </>
  );
}
