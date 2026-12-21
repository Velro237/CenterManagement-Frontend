import { router, Stack } from 'expo-router';
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, HelperText, IconButton, Text, TextInput } from 'react-native-paper';

import { weekdayShort } from '@/api/classes';
import {
  listRooms,
  listTimeSlots,
  removeRoom,
  removeTimeSlot,
  roomOverview,
  saveRoom,
  saveTimeSlot,
  type Room,
  type RoomOverviewClass,
  type TimeSlot,
} from '@/api/scheduling';
import { useActive, useSetting } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { useRight } from '@/features/staff/useRights';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';

const timeRe = /^\d{2}:\d{2}$/;

/** Owner / front desk: the centre's rooms (with capacity), their occupancy, and time slots when the centre uses batches. */
export default function RoomsScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const batches = useSetting<string>('schedule_type', 'single_class') === 'batches';
  const useSlots = useSetting('use_rooms', false) || batches;
  const roomsRight = useRight('rooms');
  const canEdit = role === 'owner' || (role === 'front_desk' && roomsRight);
  const canRemove = role === 'owner';
  const [version, setVersion] = useState(0);
  return (
    <Screen testID="rooms-screen">
      <Stack.Screen options={{ headerShown: true, title: t('sched.rooms_title') }} />
      {centreId ? <RoomsSection centreId={centreId} canEdit={canEdit} canRemove={canRemove} onChanged={() => setVersion((v) => v + 1)} /> : null}
      {centreId ? <OccupancySection key={version} centreId={centreId} /> : null}
      {useSlots && centreId ? <SlotsSection centreId={centreId} canEdit={canEdit} canRemove={canRemove} /> : null}
    </Screen>
  );
}

function RoomsSection({ centreId, canEdit, canRemove, onChanged }: { centreId: string; canEdit: boolean; canRemove: boolean; onChanged: () => void }) {
  const { t } = useTranslation();
  const rooms = useAsync(() => listRooms(centreId), [centreId]);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const run = async (fn: () => Promise<unknown>): Promise<boolean> => {
    setError(null);
    setSaved(false);
    try {
      await fn();
      await rooms.reload();
      onChanged();
      setSaved(true);
      return true;
    } catch (e) {
      setError(errorText(t, e));
      return false;
    }
  };
  return (
    <>
      <SectionTitle>{t('sched.rooms')}</SectionTitle>
      <AsyncView state={rooms}>
        {(rows) => (
          <>
            {rows.length === 0 ? <EmptyState title={t('sched.no_rooms')} hint={t('rooms.empty_hint')} /> : null}
            {rows.map((r) => (
              <RoomRow
                key={r.id}
                room={r}
                canEdit={canEdit}
                onSave={(name, cap) => run(() => saveRoom(centreId, name, cap, r.id))}
                onRemove={canRemove ? () => run(() => removeRoom(r.id)) : undefined}
              />
            ))}
            {canEdit ? <NewRoom key={rows.length} onSave={(name, cap) => run(() => saveRoom(centreId, name, cap))} /> : null}
          </>
        )}
      </AsyncView>
      {error ? (
        <HelperText type="error" testID="rooms-error">
          {error}
        </HelperText>
      ) : saved ? (
        <HelperText type="info" testID="rooms-saved">
          {t('common.saved')}
        </HelperText>
      ) : null}
    </>
  );
}

const capText = (c: number | null) => (c == null ? '' : String(c));

/**
 * One room: name and capacity are saved when a field is left or Enter is pressed (QA 2026-12-21:
 * a renamed room came back unchanged because the small save icon was not noticed), and with the Save button.
 */
function RoomRow({
  room,
  canEdit,
  onSave,
  onRemove,
}: {
  room: Room;
  canEdit: boolean;
  onSave: (name: string, cap: number | null) => Promise<boolean>;
  onRemove?: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(room.name);
  const [cap, setCap] = useState(capText(room.capacity));
  const saving = useRef(false);
  // the list reloads after a save: take over what the server now holds
  const [seen, setSeen] = useState(`${room.name}|${room.capacity}`);
  if (seen !== `${room.name}|${room.capacity}`) {
    setSeen(`${room.name}|${room.capacity}`);
    setName(room.name);
    setCap(capText(room.capacity));
  }
  const changed = name.trim() !== room.name || cap !== capText(room.capacity);
  const commit = async () => {
    if (!changed || !name.trim() || saving.current) return;
    saving.current = true;
    try {
      await onSave(name.trim(), cap ? Number(cap) : null);
    } finally {
      saving.current = false;
    }
  };
  if (!canEdit)
    return (
      <Text testID={`room-${room.name}`}>
        {room.name}
        {room.capacity ? ` · ${t('sched.capacity_n', { count: room.capacity })}` : ''}
      </Text>
    );
  return (
    <Row>
      <TextInput
        dense
        mode="outlined"
        style={{ flex: 1 }}
        value={name}
        onChangeText={setName}
        onBlur={commit}
        onSubmitEditing={commit}
        returnKeyType="done"
        testID={`room-name-${room.name}`}
      />
      <TextInput
        dense
        mode="outlined"
        style={{ width: 90 }}
        keyboardType="number-pad"
        label={t('sched.capacity')}
        value={cap}
        onChangeText={(v) => setCap(v.replace(/\D/g, ''))}
        onBlur={commit}
        onSubmitEditing={commit}
        returnKeyType="done"
        testID={`room-capacity-${room.name}`}
      />
      {changed ? (
        <Button compact mode="contained" icon="content-save" disabled={!name.trim()} onPress={commit} testID={`room-save-${room.name}`}>
          {t('common.save')}
        </Button>
      ) : null}
      {onRemove ? <IconButton icon="delete-outline" testID={`room-remove-${room.name}`} onPress={onRemove} /> : null}
    </Row>
  );
}

function NewRoom({ onSave }: { onSave: (name: string, cap: number | null) => Promise<boolean> }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [cap, setCap] = useState('');
  const add = () => (name.trim() ? onSave(name.trim(), cap ? Number(cap) : null) : undefined);
  return (
    <Row>
      <TextInput
        dense
        mode="outlined"
        style={{ flex: 1 }}
        label={t('sched.new_room')}
        value={name}
        onChangeText={setName}
        onSubmitEditing={add}
        returnKeyType="done"
        testID="room-new-name"
      />
      <TextInput
        dense
        mode="outlined"
        style={{ width: 90 }}
        keyboardType="number-pad"
        label={t('sched.capacity')}
        value={cap}
        onChangeText={(v) => setCap(v.replace(/\D/g, ''))}
        onSubmitEditing={add}
        returnKeyType="done"
        testID="room-new-capacity"
      />
      <IconButton icon="plus" testID="room-add" disabled={!name.trim()} onPress={add} />
    </Row>
  );
}

function hours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

/** Which course uses which room, at what times; double bookings and full rooms are flagged. */
function OccupancySection({ centreId }: { centreId: string }) {
  const { t } = useTranslation();
  const ov = useAsync(() => roomOverview(centreId), [centreId]);
  return (
    <>
      <SectionTitle>{t('rooms.occupancy')}</SectionTitle>
      <AsyncView state={ov}>
        {(d) => (
          <View style={{ gap: 8 }}>
            {d.rooms.map((r) => (
              <Card mode="outlined" key={r.id} testID={`occupancy-${r.name}`}>
                <Card.Title
                  title={`${r.name}${r.capacity ? ` · ${t('sched.capacity_n', { count: r.capacity })}` : ''}`}
                  subtitle={
                    r.classes.length
                      ? t('rooms.room_summary', { count: r.classes.length, hours: hours(r.week_minutes) })
                      : t('rooms.room_free')
                  }
                  right={() =>
                    r.conflicts > 0 ? (
                      <Chip compact icon="alert" style={{ marginRight: 8 }} testID={`occupancy-conflict-${r.name}`}>
                        {t('rooms.double_booked')}
                      </Chip>
                    ) : null
                  }
                />
                {r.classes.length ? (
                  <Card.Content style={{ gap: 4 }}>
                    {r.classes.map((c) => (
                      <ClassLine key={c.id} c={c} capacity={r.capacity} />
                    ))}
                  </Card.Content>
                ) : null}
              </Card>
            ))}
            {d.unassigned.length ? (
              <Card mode="outlined" testID="occupancy-unassigned">
                <Card.Title title={t('rooms.unassigned')} subtitle={t('rooms.unassigned_hint')} />
                <Card.Content style={{ gap: 4 }}>
                  {d.unassigned.map((c) => (
                    <ClassLine key={c.id} c={c} capacity={null} />
                  ))}
                </Card.Content>
              </Card>
            ) : null}
          </View>
        )}
      </AsyncView>
    </>
  );
}

function ClassLine({ c, capacity }: { c: RoomOverviewClass; capacity: number | null }) {
  const { t } = useTranslation();
  const times = [...new Set((c.schedule ?? []).map((s) => `${weekdayShort(s.weekday)} ${s.start}-${s.end}`))].join(', ');
  const warn = c.clashes_with.length > 0 || c.over_capacity;
  return (
    <View>
      <Text variant="bodyMedium" onPress={() => router.push(`/class/${c.id}`)} testID={`occupancy-class-${c.name}`} style={{ fontWeight: '600' }}>
        {c.level ? `${c.level} · ` : ''}
        {c.name}
        {c.running ? '' : ` · ${t('rooms.starts', { date: formatDate(c.start_date) })}`}
      </Text>
      <Text variant="bodySmall">
        {[times, c.teacher, capacity ? `${c.students}/${capacity}` : t('rooms.students_n', { count: c.students })].filter(Boolean).join(' · ')}
      </Text>
      {warn ? (
        <HelperText type="error" style={{ paddingHorizontal: 0 }}>
          {[
            c.clashes_with.length ? t('rooms.clashes_with', { classes: c.clashes_with.join(', ') }) : null,
            c.over_capacity ? t('rooms.over_capacity') : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </HelperText>
      ) : null}
    </View>
  );
}

function SlotsSection({ centreId, canEdit, canRemove }: { centreId: string; canEdit: boolean; canRemove: boolean }) {
  const { t } = useTranslation();
  const slots = useAsync(() => listTimeSlots(centreId), [centreId]);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await slots.reload();
    } catch (e) {
      setError(errorText(t, e));
    }
  };
  return (
    <>
      <SectionTitle>{t('sched.slots')}</SectionTitle>
      <AsyncView state={slots}>
        {(rows) => (
          <>
            {rows.length === 0 ? <EmptyState title={t('sched.no_slots')} /> : null}
            {rows.map((s) => (
              <SlotRow key={s.id} slot={s} canEdit={canRemove} onRemove={() => run(() => removeTimeSlot(s.id))} />
            ))}
            {canEdit ? <NewSlot key={rows.length} onSave={(v) => run(() => saveTimeSlot(centreId, v))} /> : null}
          </>
        )}
      </AsyncView>
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </>
  );
}

function SlotRow({ slot, canEdit, onRemove }: { slot: TimeSlot; canEdit: boolean; onRemove: () => void }) {
  return (
    <Card mode="outlined" testID={`slot-${slot.name}`}>
      <Card.Title
        title={`${slot.name} · ${slot.start_time.slice(0, 5)}–${slot.end_time.slice(0, 5)}`}
        subtitle={[...slot.weekdays]
          .sort()
          .map((d) => weekdayShort(d))
          .join(' ')}
        right={() => (canEdit ? <IconButton icon="delete-outline" onPress={onRemove} /> : null)}
      />
    </Card>
  );
}

function NewSlot({ onSave }: { onSave: (v: { name: string; weekdays: number[]; start: string; end: string }) => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [start, setStart] = useState('08:00');
  const [end, setEnd] = useState('10:00');
  const valid = name.trim() && days.length > 0 && timeRe.test(start) && timeRe.test(end) && end > start;
  return (
    <Card mode="outlined">
      <Card.Content style={{ gap: 8 }}>
        <TextInput dense mode="outlined" label={t('sched.new_slot')} value={name} onChangeText={setName} testID="slot-new-name" placeholder="08h" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <Chip key={d} compact selected={days.includes(d)} onPress={() => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]))}>
              {weekdayShort(d)}
            </Chip>
          ))}
        </View>
        <Row>
          <TextInput dense mode="outlined" style={{ width: 90 }} value={start} onChangeText={setStart} testID="slot-new-start" />
          <TextInput dense mode="outlined" style={{ width: 90 }} value={end} onChangeText={setEnd} testID="slot-new-end" />
          <Button mode="contained" icon="plus" disabled={!valid} testID="slot-add" onPress={() => onSave({ name: name.trim(), weekdays: days, start, end })}>
            {t('common.add')}
          </Button>
        </Row>
      </Card.Content>
    </Card>
  );
}
