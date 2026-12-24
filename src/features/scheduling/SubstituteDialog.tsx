import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Chip, Dialog, HelperText, Portal, Text } from 'react-native-paper';

import { weekdayShort } from '@/api/classes';
import { canOverride, type Conflict } from '@/api/scheduling';
import { setSubstitute } from '@/api/teaching';
import { Row } from '@/components/ui';
import { errorText } from '@/lib/errors';
import { parseDateInput } from '@/lib/format';
import { ConflictDialog } from './ConflictDialog';
import { SubstitutePicker } from './TeacherPicker';
import { DateInput } from '@/components/DateInput';

/**
 * Staff: another teacher gives some lessons of the course (e.g. only Tue/Thu, or a date range);
 * the class teacher stays in charge of the course. "No substitute" gives the lessons back.
 */
export function SubstituteDialog({
  classId,
  visible,
  onDismiss,
  onSaved,
}: {
  classId: string;
  visible: boolean;
  onDismiss: () => void;
  onSaved: (n: number) => void;
}) {
  const { t } = useTranslation();
  const [teacher, setTeacher] = useState('');
  const [days, setDays] = useState<number[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [conflicts, setConflicts] = useState<{ list: Conflict[]; can: boolean } | null>(null);
  const [blocked, setBlocked] = useState(false);
  const fromIso = from.trim() ? parseDateInput(from) : null;
  const toIso = to.trim() ? parseDateInput(to) : null;
  const dateError = (from.trim() && !fromIso) || (to.trim() && !toIso) ? t('errors.date') : fromIso && toIso && toIso < fromIso ? t('planning.to_before_from') : null;

  const run = async (reason?: string) => {
    setError(null);
    setBusy(true);
    try {
      const r = await setSubstitute(classId, teacher || null, { weekdays: days, from: fromIso, to: toIso, reason });
      if (r.conflicts?.length && !r.saved) {
        setConflicts({ list: r.conflicts, can: canOverride(r) });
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
            <DateInput dense mode="outlined" style={{ flex: 1, minWidth: 130 }} label={t('substitute.from')} value={from} onChangeText={setFrom} testID="sub-from" />
            <DateInput dense mode="outlined" style={{ flex: 1, minWidth: 130 }} label={t('substitute.to')} value={to} onChangeText={setTo} testID="sub-to" />
          </Row>
          {/* who is free depends on the days and the period chosen above */}
          {visible ? <SubstitutePicker classId={classId} weekdays={days} from={fromIso} to={toIso} value={teacher} onChange={setTeacher} onBlocked={setBlocked} /> : null}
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
          <Button testID="sub-save" disabled={busy || !!dateError || blocked} loading={busy} onPress={() => void run()}>
            {t('common.save')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
    <ConflictDialog conflicts={conflicts?.list ?? null} canOverride={conflicts?.can} onCancel={() => setConflicts(null)} onOverride={(reason) => run(reason)} />
    </>
  );
}
