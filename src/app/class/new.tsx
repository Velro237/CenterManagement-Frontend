import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, IconButton, TextInput } from 'react-native-paper';

import { createClass, listLevels, listTeachers, WEEKDAYS_FR } from '@/api/classes';
import type { ScheduleSlot } from '@/api/types';
import { useActive } from '@/auth/AuthProvider';
import { Row, Screen, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { levelLabel } from '@/lib/levels';

const dateRe = /^\d{4}-\d{2}-\d{2}$/;
const timeRe = /^\d{2}:\d{2}$/;

export default function NewClassScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const levels = useAsync(() => listLevels(centreId!), [centreId], !!centreId);
  const teachers = useAsync(() => listTeachers(centreId!), [centreId], !!centreId);
  const today = new Date();
  const [f, setF] = useState({ level_id: '', name: '', room: '', teacher_id: '', start_date: isoDate(today), end_date: isoDate(new Date(today.getTime() + 84 * 86400000)) });
  const [slots, setSlots] = useState<ScheduleSlot[]>([{ weekday: 1, start: '08:00', end: '10:00' }]);
  const [error, setError] = useState<string | null>(null);
  const valid = f.level_id && f.name.trim() && dateRe.test(f.start_date) && dateRe.test(f.end_date) && f.end_date >= f.start_date && slots.every((s) => timeRe.test(s.start) && timeRe.test(s.end) && s.end > s.start);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: t('classes.new') }} />
      <Picker label={t('common.level')} value={f.level_id} onChange={(v) => setF((x) => ({ ...x, level_id: v }))} options={(levels.data ?? []).map((l) => ({ value: l.id, label: `${levelLabel(t, l)} · ${l.name}` }))} />
      <TextInput mode="outlined" label={`${t('common.name')} *`} value={f.name} onChangeText={(v) => setF((x) => ({ ...x, name: v }))} placeholder="A1 Matin" />
      <TextInput mode="outlined" label={t('classes.room')} value={f.room} onChangeText={(v) => setF((x) => ({ ...x, room: v }))} />
      <Picker label={t('classes.teacher')} value={f.teacher_id} onChange={(v) => setF((x) => ({ ...x, teacher_id: v }))} options={(teachers.data ?? []).map((p) => ({ value: p.id, label: p.full_name }))} />
      <Row>
        <TextInput style={{ flex: 1 }} mode="outlined" label={t('classes.start')} value={f.start_date} onChangeText={(v) => setF((x) => ({ ...x, start_date: v }))} />
        <TextInput style={{ flex: 1 }} mode="outlined" label={t('classes.end')} value={f.end_date} onChangeText={(v) => setF((x) => ({ ...x, end_date: v }))} />
      </Row>
      <SectionTitle>{t('classes.schedule')}</SectionTitle>
      {slots.map((s, i) => (
        <Row key={i}>
          <Picker label={t('classes.weekday')} value={String(s.weekday)} onChange={(v) => setSlots((x) => x.map((y, j) => (j === i ? { ...y, weekday: Number(v) } : y)))} options={[1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: String(d), label: WEEKDAYS_FR[d] }))} />
          <TextInput dense mode="outlined" style={{ width: 90 }} value={s.start} onChangeText={(v) => setSlots((x) => x.map((y, j) => (j === i ? { ...y, start: v } : y)))} />
          <TextInput dense mode="outlined" style={{ width: 90 }} value={s.end} onChangeText={(v) => setSlots((x) => x.map((y, j) => (j === i ? { ...y, end: v } : y)))} />
          <IconButton icon="delete" onPress={() => setSlots((x) => x.filter((_, j) => j !== i))} />
        </Row>
      ))}
      <Button icon="plus" onPress={() => setSlots((x) => [...x, { weekday: 3, start: '08:00', end: '10:00' }])} style={{ alignSelf: 'flex-start' }}>
        {t('classes.add_slot')}
      </Button>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button
        mode="contained"
        disabled={!valid}
        onPress={async () => {
          try {
            const r = await createClass(centreId!, { ...f, teacher_id: f.teacher_id || undefined, room: f.room || undefined, schedule: slots });
            router.replace(`/class/${r.id}`);
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        {t('common.save')}
      </Button>
    </Screen>
  );
}
