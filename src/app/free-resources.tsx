import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, List, TextInput } from 'react-native-paper';

import { availableResources, isTime, type FreeResources } from '@/api/planning';
import { useActive } from '@/auth/AuthProvider';
import { Row, Screen, SectionTitle } from '@/components/ui';
import { errorText } from '@/lib/errors';
import { formatDate, isoDate, parseDateInput } from '@/lib/format';
import { DateInput } from '@/components/DateInput';

const STATE_COLOR: Record<string, string> = { free: '#0F9D58', busy: '#B45309', absent: '#B3261E', unavailable: '#757575' };

/** Owner / front desk: which rooms and teachers are free for a time window (e.g. to place a make-up lesson or find cover). */
export default function FreeResourcesScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const [date, setDate] = useState(isoDate());
  const [start, setStart] = useState('08:00');
  const [end, setEnd] = useState('10:00');
  const [data, setData] = useState<FreeResources | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dateIso = parseDateInput(date);
  const problem = !dateIso ? t('errors.date') : !isTime(start) || !isTime(end) ? t('planning.time_format') : end <= start ? t('planning.end_after_start') : null;
  const valid = !problem;
  const search = async () => {
    setBusy(true);
    setError(null);
    try {
      setData(await availableResources(centreId!, dateIso!, start, end));
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen testID="free-resources">
      <Stack.Screen options={{ headerShown: true, title: t('planning.free_title') }} />
      <Row style={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <DateInput dense mode="outlined" label={t('planning.date')} value={date} onChangeText={setDate} style={{ minWidth: 150 }} testID="fr-date" />
        <TextInput dense mode="outlined" label={t('planning.start')} value={start} onChangeText={setStart} style={{ width: 90 }} testID="fr-start" />
        <TextInput dense mode="outlined" label={t('planning.end')} value={end} onChangeText={setEnd} style={{ width: 90 }} testID="fr-end" />
        <Button mode="contained" icon="magnify" testID="fr-search" disabled={!valid || busy} loading={busy} onPress={search}>
          {t('planning.search')}
        </Button>
      </Row>
      {problem ? <HelperText type="info" testID="fr-problem">{problem}</HelperText> : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {data ? (
        <>
          {data.rooms.length ? (
            <>
              <SectionTitle>{`${t('planning.rooms')} · ${formatDate(dateIso ?? date)} ${start}–${end}`}</SectionTitle>
              {data.rooms.map((r) => (
                <List.Item
                  key={r.id}
                  testID={`fr-room-${r.id}`}
                  title={`${r.name}${r.capacity ? ` · ${t('sched.capacity_n', { count: r.capacity })}` : ''}`}
                  description={r.busy_with ? t('planning.room_busy', { class: r.busy_with }) : t('planning.room_free')}
                  left={(p) => <List.Icon {...p} icon="door" color={r.busy_with ? STATE_COLOR.busy : STATE_COLOR.free} />}
                />
              ))}
            </>
          ) : null}
          <SectionTitle>{t('planning.teachers')}</SectionTitle>
          {data.teachers.map((p) => (
            <List.Item
              key={p.id}
              testID={`fr-teacher-${p.id}`}
              title={p.name}
              description={`${t(`roles.${p.role}`)} · ${t(`planning.state_${p.state}`)}`}
              left={(lp) => <List.Icon {...lp} icon="account" color={STATE_COLOR[p.state]} />}
            />
          ))}
        </>
      ) : null}
    </Screen>
  );
}
