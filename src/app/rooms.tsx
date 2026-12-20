import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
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
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

const timeRe = /^\d{2}:\d{2}$/;

/** Owner / front desk: the centre's rooms (with capacity), their occupancy, and time slots when the centre uses batches. */
export default function RoomsScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const useSlots = useSetting<string>('schedule_type', 'single_class') === 'batches';
  const canEdit = role === 'owner' || role === 'front_desk';
  const [version, setVersion] = useState(0);
  return (
    <Screen testID="rooms-screen">
      <Stack.Screen options={{ headerShown: true, title: t('sched.rooms_title') }} />
      {centreId ? <RoomsSection centreId={centreId} canEdit={canEdit} onChanged={() => setVersion((v) => v + 1)} /> : null}
      {centreId ? <OccupancySection key={version} centreId={centreId} /> : null}
      {useSlots && centreId ? <SlotsSection centreId={centreId} canEdit={canEdit} /> : null}
    </Screen>
  );
}

function RoomsSection({ centreId, canEdit, onChanged }: { centreId: string; canEdit: boolean; onChanged: () => void }) {
  const { t } = useTranslation();
  const rooms = useAsync(() => listRooms(centreId), [centreId]);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await rooms.reload();
      onChanged();
    } catch (e) {
      setError(errorText(t, e));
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
                key={`${r.id}:${r.name}:${r.capacity}`}
                room={r}
                canEdit={canEdit}
                onSave={(name, cap) => run(() => saveRoom(centreId, name, cap, r.id))}
                onRemove={() => run(() => removeRoom(r.id))}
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
      ) : null}
    </>
  );
}

function RoomRow({
  room,
  canEdit,
  onSave,
  onRemove,
}: {
  room: Room;
  canEdit: boolean;
  onSave: (name: string, cap: number | null) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(room.name);
  const [cap, setCap] = useState(room.capacity == null ? '' : String(room.capacity));
  const changed = name.trim() !== room.name || cap !== (room.capacity == null ? '' : String(room.capacity));
  if (!canEdit)
    return (
      <Text testID={`room-${room.name}`}>
        {room.name}
        {room.capacity ? ` · ${t('sched.capacity_n', { count: room.capacity })}` : ''}
      </Text>
    );
  return (
    <Row>
      <TextInput dense mode="outlined" style={{ flex: 1 }} value={name} onChangeText={setName} testID={`room-name-${room.name}`} />
      <TextInput
        dense
        mode="outlined"
        style={{ width: 90 }}
        keyboardType="number-pad"
        label={t('sched.capacity')}
        value={cap}
        onChangeText={(v) => setCap(v.replace(/\D/g, ''))}
      />
      {changed ? <IconButton icon="content-save" onPress={() => onSave(name.trim(), cap ? Number(cap) : null)} /> : null}
      <IconButton icon="delete-outline" testID={`room-remove-${room.name}`} onPress={onRemove} />
    </Row>
  );
}

function NewRoom({ onSave }: { onSave: (name: string, cap: number | null) => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [cap, setCap] = useState('');
  return (
    <Row>
      <TextInput dense mode="outlined" style={{ flex: 1 }} label={t('sched.new_room')} value={name} onChangeText={setName} testID="room-new-name" />
      <TextInput
        dense
        mode="outlined"
        style={{ width: 90 }}
        keyboardType="number-pad"
        label={t('sched.capacity')}
        value={cap}
        onChangeText={(v) => setCap(v.replace(/\D/g, ''))}
        testID="room-new-capacity"
      />
      <IconButton icon="plus" testID="room-add" disabled={!name.trim()} onPress={() => onSave(name.trim(), cap ? Number(cap) : null)} />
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
  const times = (c.schedule ?? []).map((s) => `${weekdayShort(s.weekday)} ${s.start}-${s.end}`).join(', ');
  const warn = c.clashes_with.length > 0 || c.over_capacity;
  return (
    <View>
      <Text variant="bodyMedium" onPress={() => router.push(`/class/${c.id}`)} testID={`occupancy-class-${c.name}`} style={{ fontWeight: '600' }}>
        {c.level ? `${c.level} · ` : ''}
        {c.name}
        {c.running ? '' : ` · ${t('rooms.starts', { date: c.start_date })}`}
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

function SlotsSection({ centreId, canEdit }: { centreId: string; canEdit: boolean }) {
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
              <SlotRow key={s.id} slot={s} canEdit={canEdit} onRemove={() => run(() => removeTimeSlot(s.id))} />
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
