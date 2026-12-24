import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, IconButton, Text, TextInput } from 'react-native-paper';

import { CEFR_KEYS, ensureCefrLevels, listLevels, weekdayShort } from '@/api/classes';
import { planIntake } from '@/api/intakes';
import { canOverride, conflictsOf, createClassChecked, listTimeSlots, slotSchedule, type Conflict, type NewClassInput } from '@/api/scheduling';
import type { LevelRow, ScheduleSlot } from '@/api/types';
import { useActive } from '@/auth/AuthProvider';
import { Row, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { ConflictDialog } from '@/features/scheduling/ConflictDialog';
import { RoomPicker } from '@/features/scheduling/RoomPicker';
import { TeacherPicker } from '@/features/scheduling/TeacherPicker';
import { isoDate, isIsoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { levelLabel } from '@/lib/levels';
import { errorText } from '@/lib/errors';
import { useRight } from '@/features/staff/useRights';
import { DateInput } from '@/components/DateInput';
import { CohortPriceFields } from './CohortPrice';

const timeRe = /^\d{2}:\d{2}$/;
const MANUAL = '';

type Props = {
  intake: boolean;
  initialLevel?: string;
  initialStart?: string;
  initialTime?: string;
  initialEndTime?: string;
  initialRoom?: string;
  initialTeacher?: string;
  fixedLevel?: LevelRow;
  onSaved: (id: string) => void;
  onCancel?: () => void;
};

export default function ClassForm({ intake, initialLevel, initialStart, initialTime, initialEndTime, initialRoom, initialTeacher, fixedLevel, onSaved, onCancel }: Props) {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const scheduleRight = useRight('schedule');
  const levels = useAsync(() => listLevels(centreId!), [centreId], !!centreId && !fixedLevel);
  // German levels A1–C2 are always offered: add missing ones once (older centres), then reload
  const ensured = useRef(false);
  useEffect(() => {
    if (!centreId || !levels.data || ensured.current || (role !== 'owner' && role !== 'front_desk')) return;
    const have = new Set(levels.data.filter((l) => l.language === 'de').map((l) => l.level_key));
    if (CEFR_KEYS.every((k) => have.has(k))) return;
    ensured.current = true;
    void ensureCefrLevels(centreId)
      .then((n) => (n > 0 ? levels.reload() : undefined))
      .catch(() => undefined);
  }, [centreId, levels, role]);
  const timeSlots = useAsync(() => listTimeSlots(centreId!), [centreId], !!centreId);
  const startDate = initialStart && isIsoDate(initialStart) ? initialStart : isoDate();
  const [f, setF] = useState({
    level_id: fixedLevel?.id ?? initialLevel ?? '',
    name: '',
    intake_label: '',
    capacity: '',
    room_id: initialRoom || '',
    time_slot_id: MANUAL,
    teacher_id: initialTeacher || '',
    start_date: startDate,
    end_date: intake ? '' : new Date(Date.parse(startDate + 'T00:00:00Z') + 84 * 86400000).toISOString().slice(0, 10),
  });
  // price of the cohort: the central level price until the owner changes it (a new level starts again from its central price)
  const [price, setPrice] = useState<{ level: string; course: string; book: string }>({ level: '', course: '', book: '' });
  const pickedLevel = fixedLevel ?? (levels.data ?? []).find((l) => l.id === f.level_id);
  const shownPrice =
    pickedLevel && price.level !== pickedLevel.id
      ? { level: pickedLevel.id, course: String(pickedLevel.price_course), book: String(pickedLevel.price_book) }
      : price;
  const ownPrice =
    role === 'owner' && pickedLevel && shownPrice.course !== '' && shownPrice.book !== ''
      ? { price_course: Number(shownPrice.course), price_book: Number(shownPrice.book) }
      : {};
  const [slots, setSlots] = useState<ScheduleSlot[]>(() => [{
    weekday: initialTime ? new Date(startDate + 'T00:00:00Z').getUTCDay() || 7 : 1,
    start: initialTime && timeRe.test(initialTime) ? initialTime : '08:00',
    end: initialEndTime && timeRe.test(initialEndTime) ? initialEndTime : '10:00',
  }]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [conflicts, setConflicts] = useState<{ list: Conflict[]; can: boolean } | null>(null);
  const [teacherBusy, setTeacherBusy] = useState(false);
  const slot = (timeSlots.data ?? []).find((s) => s.id === f.time_slot_id);
  const manual = !slot;
  // two times on the same day that overlap (or the same time twice) are one booking too many
  const overlap = slots.some((a, i) => slots.some((b, j) => j > i && a.weekday === b.weekday && a.start < b.end && b.start < a.end));
  const valid =
    centreId && pickedLevel && (intake ? role === 'owner' : role === 'owner' || (role === 'front_desk' && scheduleRight)) &&
    (intake || f.name.trim()) &&
    isIsoDate(f.start_date) &&
    (intake && !f.end_date ? true : isIsoDate(f.end_date) && f.end_date >= f.start_date) &&
    (!f.capacity || (Number.isInteger(Number(f.capacity)) && Number(f.capacity) >= 1)) &&
    (!manual || (slots.every((s) => timeRe.test(s.start) && timeRe.test(s.end) && s.end > s.start) && !overlap));

  const input = (): NewClassInput => ({
    level_id: f.level_id,
    name: f.name,
    teacher_id: f.teacher_id || undefined,
    start_date: f.start_date,
    end_date: f.end_date,
    room_id: f.room_id || undefined,
    ...(slot ? { time_slot_id: slot.id } : { schedule: slots }),
    ...ownPrice,
  });
  const save = async (reason?: string) => {
    const r = intake
      ? await planIntake(
          centreId!,
          {
            ...input(),
            name: f.name.trim() || undefined,
            end_date: f.end_date || undefined,
            intake_label: f.intake_label.trim() || undefined,
            capacity: f.capacity ? Number(f.capacity) : undefined,
          },
          reason,
        )
      : await createClassChecked(centreId!, input(), reason);
    const c = conflictsOf(r);
    if (c) return setConflicts({ list: c, can: canOverride(r) });
    setConflicts(null);
    if (!('id' in r) || !r.id) throw new Error(t('common.error'));
    onSaved(r.id);
  };

  return (
    <>
      {intake ? (
        <HelperText type="info" testID="intake-plan-hint">
          {t('intake.plan_hint')}
        </HelperText>
      ) : null}
      {fixedLevel ? (
        <Text variant="titleMedium" testID="intake-fixed-level">
          {t('common.level')} · {levelLabel(t, fixedLevel)}
        </Text>
      ) : <Picker
        testID="class-level"
        label={t('common.level')}
        value={f.level_id}
        onChange={(v) => setF((x) => ({ ...x, level_id: v }))}
        options={(levels.data ?? []).map((l) => ({ value: l.id, label: `${levelLabel(t, l)} · ${l.name}` }))}
      />}
      {levels.error ? (
        <HelperText type="error" testID="class-level-error">
          {errorText(t, levels.error)}
        </HelperText>
      ) : null}
      {pickedLevel ? (
        <CohortPriceFields
          level={pickedLevel}
          course={shownPrice.course}
          book={shownPrice.book}
          editable={role === 'owner'}
          onChange={(v) => setPrice({ level: pickedLevel.id, ...v })}
        />
      ) : null}
      <TextInput
        testID="class-name"
        mode="outlined"
        label={intake ? t('intake.name_optional') : `${t('common.name')} *`}
        value={f.name}
        onChangeText={(v) => setF((x) => ({ ...x, name: v }))}
        placeholder={t('classes.name_example')}
      />
      <HelperText type="info" testID="class-name-hint">
        {intake ? t('intake.name_hint') : t('classes.name_hint')}
      </HelperText>
      {intake ? (
        <Row>
          <TextInput
            style={{ flex: 2 }}
            mode="outlined"
            testID="intake-label"
            label={t('intake.label')}
            placeholder="Rentrée février"
            value={f.intake_label}
            onChangeText={(v) => setF((x) => ({ ...x, intake_label: v }))}
          />
          <TextInput
            style={{ flex: 1 }}
            mode="outlined"
            testID="intake-capacity"
            label={t('intake.capacity')}
            keyboardType="number-pad"
            value={f.capacity}
            onChangeText={(v) => setF((x) => ({ ...x, capacity: v }))}
          />
        </Row>
      ) : null}
      <Row>
        <DateInput
          style={{ flex: 1 }}
          mode="outlined"
          testID="class-start"
          label={t('classes.start')}
          value={f.start_date}
          onChangeText={(v) => setF((x) => ({ ...x, start_date: v }))}
        />
        <DateInput
          style={{ flex: 1 }}
          mode="outlined"
          testID="class-end"
          label={intake ? t('intake.end_auto') : t('classes.end')}
          value={f.end_date}
          onChangeText={(v) => setF((x) => ({ ...x, end_date: v }))}
        />
      </Row>
      <SectionTitle>{t('classes.schedule')}</SectionTitle>
      <Picker
          testID="class-slot"
          label={t('sched.slot')}
          value={f.time_slot_id}
          onChange={(v) => setF((x) => ({ ...x, time_slot_id: v }))}
          options={[
            { value: MANUAL, label: t('sched.slot_manual') },
            ...(timeSlots.data ?? []).map((s) => ({ value: s.id, label: `${s.name} · ${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)}` })),
          ]}
      />
      {slot ? (
        <HelperText type="info">
          {slotSchedule(slot)
            .map((x) => `${weekdayShort(x.weekday)} ${x.start}-${x.end}`)
            .join(', ')}
        </HelperText>
      ) : (
        <>
          {slots.map((s, i) => (
            <Row key={i}>
              <Picker
                label={t('classes.weekday')}
                value={String(s.weekday)}
                onChange={(v) => setSlots((x) => x.map((y, j) => (j === i ? { ...y, weekday: Number(v) } : y)))}
                options={[1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: String(d), label: weekdayShort(d) }))}
              />
              <TextInput
                dense
                mode="outlined"
                style={{ width: 90 }}
                value={s.start}
                onChangeText={(v) => setSlots((x) => x.map((y, j) => (j === i ? { ...y, start: v } : y)))}
              />
              <TextInput
                dense
                mode="outlined"
                style={{ width: 90 }}
                value={s.end}
                onChangeText={(v) => setSlots((x) => x.map((y, j) => (j === i ? { ...y, end: v } : y)))}
              />
              <IconButton icon="delete" onPress={() => setSlots((x) => x.filter((_, j) => j !== i))} />
            </Row>
          ))}
          {overlap ? (
            <HelperText type="error" testID="class-slot-overlap">
              {t('planning.err_overlap')}
            </HelperText>
          ) : null}
          <Button icon="plus" testID="class-add-slot" onPress={() => setSlots(addSlot)} style={{ alignSelf: 'flex-start' }}>
            {t('classes.add_slot')}
          </Button>
        </>
      )}
      <SectionTitle>{t('teachers.room_and_teacher')}</SectionTitle>
      {centreId ? (
        <RoomPicker
          centreId={centreId}
          schedule={slot ? slotSchedule(slot) : slots}
          start={isIsoDate(f.start_date) ? f.start_date : null}
          end={isIsoDate(f.end_date) ? f.end_date : null}
          expected={f.capacity && Number.isInteger(Number(f.capacity)) ? Number(f.capacity) : null}
          value={f.room_id}
          onChange={(v) => setF((x) => ({ ...x, room_id: v }))}
          canManage={role === 'owner' || role === 'front_desk'}
        />
      ) : null}
      {centreId ? (
        <TeacherPicker
          centreId={centreId}
          schedule={slot ? slotSchedule(slot) : slots}
          start={isIsoDate(f.start_date) ? f.start_date : null}
          end={isIsoDate(f.end_date) ? f.end_date : null}
          value={f.teacher_id}
          onChange={(v) => setF((x) => ({ ...x, teacher_id: v }))}
          onBlocked={setTeacherBusy}
          optional
        />
      ) : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Row>
        <Button
          mode="contained"
          testID="class-save"
          loading={busy}
          disabled={!valid || busy || (!!f.teacher_id && teacherBusy)}
          onPress={async () => {
            if (saving.current) return;
            saving.current = true;
            setBusy(true);
            setError(null);
            try {
              await save();
            } catch (e) {
              setError(errorText(t, e));
            } finally {
              saving.current = false;
              setBusy(false);
            }
          }}
        >
          {intake && onCancel ? t('reg.create_intake') : t('common.save')}
        </Button>
        {onCancel && <Button disabled={busy} testID="intake-cancel" onPress={onCancel}>{t('common.cancel')}</Button>}
      </Row>
      <ConflictDialog conflicts={conflicts?.list ?? null} canOverride={conflicts?.can} onCancel={() => setConflicts(null)} onOverride={save} />
    </>
  );
}

/** Next time slot: same hours as the last one, on the next weekday that has none yet. */
function addSlot(x: ScheduleSlot[]): ScheduleSlot[] {
  const last = x[x.length - 1];
  const start = last?.start ?? '08:00';
  const end = last?.end ?? '10:00';
  const from = last?.weekday ?? 0;
  const used = new Set(x.map((s) => s.weekday));
  const day = [1, 2, 3, 4, 5, 6, 7].map((k) => ((from + k - 1) % 7) + 1).find((d) => !used.has(d)) ?? ((from % 7) + 1);
  return [...x, { weekday: day, start, end }];
}
