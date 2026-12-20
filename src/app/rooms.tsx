import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, HelperText, IconButton, Text, TextInput } from 'react-native-paper';

import { weekdayShort } from '@/api/classes';
import { listRooms, listTimeSlots, removeRoom, removeTimeSlot, saveRoom, saveTimeSlot, type Room, type TimeSlot } from '@/api/scheduling';
import { useActive, useSetting } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

const timeRe = /^\d{2}:\d{2}$/;

/** Owner / front desk: rooms (with capacity) and time slots (batches), each shown only when the centre uses it. */
export default function RoomsScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const useRooms = useSetting<boolean>('use_rooms', false);
  const useSlots = useSetting<string>('schedule_type', 'single_class') === 'batches';
  const canEdit = role === 'owner' || role === 'front_desk';
  return (
    <Screen testID="rooms-screen">
      <Stack.Screen options={{ headerShown: true, title: t('sched.rooms_title') }} />
      {!useRooms && !useSlots ? <EmptyState title={t('sched.off')} hint={t('sched.off_hint')} /> : null}
      {useRooms && centreId ? <RoomsSection centreId={centreId} canEdit={canEdit} /> : null}
      {useSlots && centreId ? <SlotsSection centreId={centreId} canEdit={canEdit} /> : null}
    </Screen>
  );
}

function RoomsSection({ centreId, canEdit }: { centreId: string; canEdit: boolean }) {
  const { t } = useTranslation();
  const rooms = useAsync(() => listRooms(centreId), [centreId]);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await rooms.reload();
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
            {rows.length === 0 ? <EmptyState title={t('sched.no_rooms')} /> : null}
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
