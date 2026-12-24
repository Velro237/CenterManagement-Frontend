import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, IconButton, TextInput } from 'react-native-paper';

import type { Window } from '@/api/planning';
import { Row } from '@/components/ui';
import { Picker } from '@/features/common/Picker';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

/** Weekly hours of a person: one row per weekday and time. */
export function WindowsEditor({ value, onChange }: { value: Window[]; onChange: (rows: Window[]) => void }) {
  const { t } = useTranslation();
  const set = (i: number, patch: Partial<Window>) => onChange(value.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <>
      {value.map((w, i) => (
        <Row key={i} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Picker
            testID={`win-day-${i}`}
            label={t('classes.weekday')}
            value={String(w.weekday)}
            onChange={(v) => set(i, { weekday: Number(v) })}
            options={WEEKDAYS.map((d) => ({ value: String(d), label: t(`planning.wd_${d}`) }))}
          />
          <TextInput dense mode="outlined" label={t('planning.start')} value={w.start} onChangeText={(v) => set(i, { start: v })} style={{ width: 90 }} testID={`win-start-${i}`} />
          <TextInput dense mode="outlined" label={t('planning.end')} value={w.end} onChangeText={(v) => set(i, { end: v })} style={{ width: 90 }} testID={`win-end-${i}`} />
          <IconButton icon="close" accessibilityLabel={t('common.delete')} testID={`win-remove-${i}`} onPress={() => onChange(value.filter((_, j) => j !== i))} />
        </Row>
      ))}
    </>
  );
}

export function AddWindowButton({ value, onChange }: { value: Window[]; onChange: (rows: Window[]) => void }) {
  const { t } = useTranslation();
  return (
    <Button
      icon="plus"
      testID="win-add"
      style={{ alignSelf: 'flex-start' }}
      onPress={() => {
        const last = value[value.length - 1];
        onChange([...value, { weekday: last ? Math.min(last.weekday + 1, 7) : 1, start: last?.start ?? '08:00', end: last?.end ?? '17:00' }]);
      }}
    >
      {t('planning.add_window')}
    </Button>
  );
}
