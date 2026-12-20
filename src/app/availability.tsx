import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, Checkbox, HelperText, IconButton, List, Text, TextInput } from 'react-native-paper';

import {
  addAbsence,
  availabilityOverview,
  checkWindows,
  formatMinutes,
  myAvailability,
  removeAbsence,
  saveAvailability,
  type MyAvailability,
  type Window,
} from '@/api/planning';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { errorText } from '@/lib/errors';
import { formatDate, isoDate, parseDateInput } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { DateInput } from '@/components/DateInput';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

/** Busy course slots grouped per course and time: "A1 Batch 1 Mon/Tue/Wed 08:00–10:30". */
function busyGroups(busy: MyAvailability['busy']) {
  const m = new Map<string, { class_name: string; start: string; end: string; days: number[] }>();
  for (const b of busy) {
    const k = `${b.class_name}|${b.start}|${b.end}`;
    const g = m.get(k) ?? { class_name: b.class_name, start: b.start, end: b.end, days: [] };
    g.days.push(b.weekday);
    m.set(k, g);
  }
  return [...m.values()].map((g) => ({ ...g, days: g.days.sort((a, b) => a - b) })).sort((a, b) => a.start.localeCompare(b.start));
}

/**
 * Teachers and tutors: own weekly hours and absences. Owner / front desk: the team overview
 * (hours, load, sessions without cover); tap a person to edit their hours and absences.
 */
export default function AvailabilityScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const { profile } = useLocalSearchParams<{ profile?: string }>();
  const isStaff = role === 'owner' || role === 'front_desk';
  if (!centreId) return null;
  if (isStaff && !profile) return <TeamOverview centreId={centreId} />;
  return <PersonAvailability centreId={centreId} profileId={profile || null} title={t('planning.availability')} />;
}

function TeamOverview({ centreId }: { centreId: string }) {
  const { t } = useTranslation();
  const state = useAsync(() => availabilityOverview(centreId), [centreId]);
  return (
    <Screen testID="availability-team" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('planning.team') }} />
      <Button icon="magnify" mode="outlined" testID="open-free" style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/free-resources')}>
        {t('planning.free_title')}
      </Button>
      <AsyncView state={state}>
        {(d) =>
          d.people.length === 0 ? (
            <EmptyState title={t('planning.no_sessions')} />
          ) : (
            <>
              {d.people.map((p) => (
                <List.Item
                  key={p.profile_id}
                  testID={`team-${p.profile_id}`}
                  title={`${p.name} · ${t(`roles.${p.role}`)}`}
                  description={[
                    t('planning.classes_n', { count: p.classes }),
                    t('planning.week_hours', { hours: formatMinutes(p.week_minutes) }),
                    p.windows.length ? null : t('planning.no_hours_team'),
                    p.absences.length ? p.absences.map((a) => `${formatDate(a.from)}${a.to !== a.from ? `–${formatDate(a.to)}` : ''}`).join(', ') : null,
                    p.uncovered ? t('planning.uncovered', { count: p.uncovered }) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  descriptionNumberOfLines={4}
                  left={(lp) => (
                    <List.Icon {...lp} icon={p.uncovered ? 'account-alert' : 'account-clock'} color={p.uncovered ? '#B3261E' : lp.color} />
                  )}
                  onPress={() => router.push(`/availability?profile=${p.profile_id}`)}
                />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}

function PersonAvailability({ centreId, profileId, title }: { centreId: string; profileId: string | null; title: string }) {
  const { t } = useTranslation();
  const state = useAsync(() => myAvailability(centreId, profileId), [centreId, profileId]);
  // the hours card remounts after a save (fresh windows), so its confirmation lives here
  const [savedNote, setSavedNote] = useState<string | null>(null);
  return (
    <Screen testID="availability-person" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: state.data && profileId ? t('planning.availability_of', { name: state.data.name }) : title }} />
      <AsyncView state={state}>
        {(d) => (
          <>
            <WeeklyHours
              key={JSON.stringify(d.windows)}
              centreId={centreId}
              profileId={profileId}
              data={d}
              savedNote={savedNote}
              onSaved={(note) => {
                setSavedNote(note);
                void state.reload();
              }}
            />
            <Absences centreId={centreId} profileId={profileId} data={d} onChanged={state.reload} />
          </>
        )}
      </AsyncView>
    </Screen>
  );
}

function WeeklyHours({
  centreId,
  profileId,
  data,
  savedNote,
  onSaved,
}: {
  centreId: string;
  profileId: string | null;
  data: MyAvailability;
  savedNote: string | null;
  onSaved: (note: string) => void;
}) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Window[]>(data.windows);
  const [msg, setMsg] = useState<{ type: 'error' | 'info'; text: string } | null>(savedNote ? { type: 'info', text: savedNote } : null);
  const [busy, setBusy] = useState(false);
  const set = (i: number, patch: Partial<Window>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const save = async () => {
    const err = checkWindows(rows);
    if (err) return setMsg({ type: 'error', text: t(err) });
    setBusy(true);
    setMsg(null);
    try {
      await saveAvailability(centreId, rows, profileId);
      onSaved(t('planning.saved'));
    } catch (e) {
      setMsg({ type: 'error', text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card mode="outlined" testID="weekly-hours">
      <Card.Title title={t('planning.weekly_hours')} />
      <Card.Content style={{ gap: 6 }}>
        <Text variant="bodySmall">{t('planning.weekly_hint')}</Text>
        {rows.map((w, i) => (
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
            <IconButton icon="close" testID={`win-remove-${i}`} onPress={() => setRows((r) => r.filter((_, j) => j !== i))} />
          </Row>
        ))}
        {data.busy.length ? (
          <Text variant="bodySmall">
            {t('planning.busy_with', {
              list: busyGroups(data.busy)
                .map((g) => `${g.class_name} ${g.days.map((d) => t(`planning.wd_${d}`)).join('/')} ${g.start}–${g.end}`)
                .join(' · '),
            })}
          </Text>
        ) : null}
        {msg ? (
          <HelperText type={msg.type} testID="hours-msg">
            {msg.text}
          </HelperText>
        ) : null}
      </Card.Content>
      <Card.Actions>
        <Button
          icon="plus"
          testID="win-add"
          onPress={() => {
            const last = rows[rows.length - 1];
            setRows((r) => [...r, { weekday: last ? Math.min(last.weekday + 1, 7) : 1, start: last?.start ?? '08:00', end: last?.end ?? '17:00' }]);
          }}
        >
          {t('planning.add_window')}
        </Button>
        <Button mode="contained" testID="hours-save" loading={busy} disabled={busy} onPress={save}>
          {t('planning.save_hours')}
        </Button>
      </Card.Actions>
    </Card>
  );
}

function Absences({ centreId, profileId, data, onChanged }: { centreId: string; profileId: string | null; data: MyAvailability; onChanged: () => void }) {
  const { t } = useTranslation();
  const [from, setFrom] = useState(isoDate());
  const [to, setTo] = useState(isoDate());
  const [wholeDay, setWholeDay] = useState(true);
  const [start, setStart] = useState('08:00');
  const [end, setEnd] = useState('12:00');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'error' | 'info'; text: string } | null>(null);
  const fromIso = parseDateInput(from);
  const toIso = to.trim() ? parseDateInput(to) : fromIso;
  const dateError = !fromIso || !toIso ? t('errors.date') : toIso < fromIso ? t('planning.to_before_from') : null;
  const submit = async () => {
    if (dateError || !fromIso || !toIso) return setMsg({ type: 'error', text: dateError ?? t('errors.date') });
    setBusy(true);
    setMsg(null);
    try {
      const r = await addAbsence(centreId, { from: fromIso, to: toIso, reason, start: wholeDay ? null : start, end: wholeDay ? null : end }, profileId);
      const n = r.affected_sessions.length;
      setMsg({ type: 'info', text: n ? t('planning.absence_saved_hit', { count: n }) : t('planning.absence_saved') });
      setReason('');
      onChanged();
    } catch (e) {
      setMsg({ type: 'error', text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <SectionTitle>{t('planning.absences')}</SectionTitle>
      {data.absences.length === 0 ? <Text testID="no-absences">{t('planning.no_absences')}</Text> : null}
      {data.absences.map((a) => (
        <List.Item
          key={a.id}
          testID={`absence-${a.id}`}
          title={`${formatDate(a.from)}${a.to !== a.from ? ` – ${formatDate(a.to)}` : ''}${a.start ? ` · ${a.start}–${a.end}` : ''}`}
          description={[a.reason, a.sessions ? t('planning.sessions_hit', { count: a.sessions }) : null].filter(Boolean).join(' · ')}
          left={(p) => <List.Icon {...p} icon="calendar-remove" color={a.sessions ? '#B3261E' : p.color} />}
          right={() => (
            <IconButton
              icon="delete-outline"
              testID={`absence-remove-${a.id}`}
              onPress={async () => {
                try {
                  await removeAbsence(a.id);
                  onChanged();
                } catch (e) {
                  setMsg({ type: 'error', text: errorText(t, e) });
                }
              }}
            />
          )}
        />
      ))}
      <Card mode="outlined" testID="absence-form">
        <Card.Title title={t('planning.add_absence')} />
        <Card.Content style={{ gap: 6 }}>
          <Row style={{ flexWrap: 'wrap' }}>
            <DateInput dense mode="outlined" label={t('planning.date_from')} value={from} onChangeText={setFrom} style={{ minWidth: 140 }} testID="abs-from" />
            <DateInput dense mode="outlined" label={t('planning.date_to')} value={to} onChangeText={setTo} style={{ minWidth: 140 }} testID="abs-to" />
          </Row>
          {dateError && from.trim() ? <HelperText type="error" testID="abs-date-error">{dateError}</HelperText> : null}
          <Checkbox.Item label={t('planning.whole_day')} status={wholeDay ? 'checked' : 'unchecked'} onPress={() => setWholeDay((v) => !v)} testID="abs-whole-day" />
          {!wholeDay ? (
            <Row>
              <TextInput dense mode="outlined" label={t('planning.start')} value={start} onChangeText={setStart} style={{ width: 90 }} testID="abs-start" />
              <TextInput dense mode="outlined" label={t('planning.end')} value={end} onChangeText={setEnd} style={{ width: 90 }} testID="abs-end" />
            </Row>
          ) : null}
          <TextInput dense mode="outlined" label={t('planning.reason')} value={reason} onChangeText={setReason} testID="abs-reason" />
          {msg ? (
            <HelperText type={msg.type} testID="abs-msg">
              {msg.text}
            </HelperText>
          ) : null}
        </Card.Content>
        <Card.Actions>
          <View />
          <Button mode="contained" icon="calendar-remove" testID="abs-save" loading={busy} disabled={busy} onPress={submit}>
            {t('planning.add_absence')}
          </Button>
        </Card.Actions>
      </Card>
    </>
  );
}
