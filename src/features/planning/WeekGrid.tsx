import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';

import type { MySession } from '@/api/planning';
import { addDays, type TimetableSession } from '@/api/scheduling';
import { accentCycle, palette } from '@/theme';

/** Loaded on demand (see `scheduleView.tsx`) so it stays out of the initial bundle. One block in the week table: */
export interface GridItem {
  id: string;
  date: string;
  start: string;
  end: string;
  title: string;
  /** shorter lines under the title (room, teacher, students …) */
  lines?: (string | null | undefined)[];
  /** blocks with the same key share a colour (e.g. the class id) */
  colorKey?: string;
  cancelled?: boolean;
  conflict?: boolean;
  onPress?: () => void;
  testID?: string;
}

const HOUR_H = 60;
const TIME_W = 52;
const DAY_MIN_W = 118;
/** narrowest readable block when sessions run in parallel */
const LANE_MIN_W = 92;

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
}

/** Hours shown: 08:00–18:00 at least, widened to the earliest start and latest end of the week. */
export function hourRange(items: Pick<GridItem, 'start' | 'end'>[]): { from: number; to: number } {
  let from = 8;
  let to = 18;
  for (const s of items) {
    from = Math.min(from, Math.floor(toMinutes(s.start) / 60));
    to = Math.max(to, Math.ceil(toMinutes(s.end) / 60));
  }
  return { from: Math.max(0, from), to: Math.min(24, Math.max(to, from + 1)) };
}

/** Side-by-side lanes for sessions of one day that overlap in time. */
export function layoutDay<T extends Pick<GridItem, 'start' | 'end'>>(items: T[]): { item: T; lane: number; lanes: number }[] {
  const sorted = [...items].sort((a, b) => toMinutes(a.start) - toMinutes(b.start) || toMinutes(b.end) - toMinutes(a.end));
  const out: { item: T; lane: number; lanes: number }[] = [];
  let cluster: { item: T; lane: number; lanes: number }[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    for (const c of cluster) c.lanes = laneEnds.length;
    out.push(...cluster);
    cluster = [];
    laneEnds = [];
  };
  for (const item of sorted) {
    const s = toMinutes(item.start);
    const e = Math.max(toMinutes(item.end), s + 15);
    if (s >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane < 0) {
      lane = laneEnds.length;
      laneEnds.push(e);
    } else laneEnds[lane] = e;
    cluster.push({ item, lane, lanes: 1 });
    clusterEnd = Math.max(clusterEnd, e);
  }
  flush();
  return out;
}

function colorFor(key: string | undefined): { fg: string; bg: string } {
  if (!key) return accentCycle[0];
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return accentCycle[h % accentCycle.length];
}

/** Classic week table: Monday to Sunday across, hours down the left side, one coloured block per session. */
export function WeekGrid({ week, items, today, onAdd, testID = 'week-grid' }: { week: string; items: GridItem[]; today: string; onAdd?: (date: string, time: string) => void; testID?: string }) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { from, to } = hourRange(items);
  const endHour = onAdd ? Math.max(to, 21) : to;
  const hours = Array.from({ length: endHour - from }, (_, i) => from + i);
  const bodyH = hours.length * HOUR_H;
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i)).map((date) => {
    const placed = layoutDay(items.filter((s) => s.date === date));
    const lanes = Math.max(1, ...placed.map((p) => p.lanes));
    return { date, placed, lanes, minW: Math.max(DAY_MIN_W, lanes * LANE_MIN_W) };
  });
  const minW = TIME_W + days.reduce((n, d) => n + d.minW, 0);
  // the side bar and page padding take space too: measure what the table really gets
  const [boxW, setBoxW] = useState(0);
  const scroll = (boxW || width - 48) < minW;

  const daysArea = (
    <View style={scroll ? { width: minW - TIME_W } : { flex: 1 }}>
      <View style={styles.headRow}>
        {days.map(({ date: d, lanes, minW: w }, i) => {
          const isToday = d === today;
          return (
            <View key={d} style={[styles.headCell, { flex: lanes, minWidth: w }, isToday && styles.headToday]} testID={`${testID}-day-${i + 1}`}>
              <Text variant="labelLarge" style={isToday ? { color: palette.brand } : undefined}>
                {t(`planning.wd_${i + 1}`)}
              </Text>
              <Text variant="bodySmall" style={{ color: isToday ? palette.brand : palette.muted }}>
                {`${d.slice(8, 10)}.${d.slice(5, 7)}.`}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', height: bodyH }}>
        {days.map(({ date: d, placed, lanes: dayLanes, minW: w }) => {
          return (
            <View key={d} style={[styles.dayCol, { flex: dayLanes, minWidth: w }, d === today && { backgroundColor: palette.brandSoft }, d < today && { opacity: 0.75 }]}>
              {hours.map((h) => {
                const time = String(h).padStart(2, '0') + ':00';
                const top = (h - from) * HOUR_H;
                const available = onAdd && d >= today && !placed.some(({ item }) =>
                  toMinutes(item.start) < (h + 1) * 60 && toMinutes(item.end) > h * 60);
                return available ? (
                  <Pressable key={h} onPress={() => onAdd?.(d, time)} accessibilityRole="button"
                    accessibilityLabel={t('sched.add_at_time') + ' ' + d + ' ' + time}
                    testID={'timetable-add-' + d + '-' + time}
                    style={({ pressed }) => [styles.addCell, { top }, pressed && styles.headToday]}>
                    <Icon source="plus" color={palette.muted} size={14} />
                  </Pressable>
                ) : <View key={h} style={[styles.hourLine, { top }]} />;
              })}
              {placed.map(({ item: s, lane, lanes }) => {
                const top = ((toMinutes(s.start) - from * 60) / 60) * HOUR_H;
                const height = Math.max(((toMinutes(s.end) - toMinutes(s.start)) / 60) * HOUR_H, 22);
                const c = colorFor(s.colorKey);
                const lines = (s.lines ?? []).filter(Boolean) as string[];
                return (
                  <Pressable
                    key={s.id}
                    testID={s.testID}
                    onPress={s.onPress}
                    disabled={!s.onPress}
                    accessibilityLabel={`${s.start}–${s.end} ${s.title}`}
                    style={[
                      styles.block,
                      {
                        top: top + 1,
                        height: height - 2,
                        left: `${(lane / lanes) * 100}%`,
                        width: `${100 / lanes}%`,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.blockInner,
                        {
                          backgroundColor: s.cancelled ? '#F1F5F9' : c.bg,
                          borderLeftColor: s.conflict ? palette.danger : s.cancelled ? palette.muted : c.fg,
                        },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text variant="labelSmall" numberOfLines={1} style={{ color: s.cancelled ? palette.muted : c.fg, flexShrink: 1 }}>
                          {`${s.start}–${s.end}`}
                        </Text>
                        {s.conflict ? <Icon source="alert" size={13} color={palette.danger} /> : null}
                      </View>
                      <Text
                        variant="labelMedium"
                        numberOfLines={height > 70 ? 2 : 1}
                        style={[{ color: palette.ink }, s.cancelled && { textDecorationLine: 'line-through', color: palette.muted }]}
                      >
                        {s.title}
                      </Text>
                      {height > 50
                        ? lines.slice(0, Math.max(1, Math.floor((height - 40) / 15))).map((l, i) => (
                            <Text key={i} variant="bodySmall" numberOfLines={1} style={styles.blockLine}>
                              {l}
                            </Text>
                          ))
                        : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          );
        })}
      </View>
    </View>
  );

  // the hour column stays in place while the days scroll sideways
  return (
    <View style={styles.table} testID={testID} onLayout={(e) => setBoxW(Math.round(e.nativeEvent.layout.width))}>
      <View style={{ width: TIME_W }}>
        <View style={[styles.headRow, { borderLeftWidth: 0 }]} />
        <View style={{ height: bodyH }}>
          {hours.map((h) => (
            <Text key={h} variant="bodySmall" style={[styles.hourLabel, { top: (h - from) * HOUR_H }]}>
              {`${String(h).padStart(2, '0')}:00`}
            </Text>
          ))}
        </View>
      </View>
      {scroll ? (
        <ScrollView horizontal showsHorizontalScrollIndicator style={{ flex: 1 }}>
          {daysArea}
        </ScrollView>
      ) : (
        daysArea
      )}
    </View>
  );
}

type SessionLike = TimetableSession | MySession;

/** Sessions of the centre timetable, the teacher week or a student's week as table blocks. */
export function SessionWeekGrid({
  week,
  today,
  variant,
  sessions,
  onOpen,
  onAdd,
}: {
  week: string;
  today: string;
  variant: 'centre' | 'teacher' | 'student';
  sessions: SessionLike[];
  onOpen?: (s: SessionLike) => void;
  onAdd?: (date: string, time: string) => void;
}) {
  const { t } = useTranslation();
  const items = sessions.map((s): GridItem => {
    const tt = s as Partial<TimetableSession>;
    const my = s as Partial<MySession>;
    const practice = s.kind === 'practice' ? t(variant === 'student' ? 'planning.practice' : 'tutor.practice') : null;
    const lines =
      variant === 'centre'
        ? [s.room, s.teacher, tt.students != null ? t('planning.students_n', { count: tt.students }) : null, practice]
        : variant === 'teacher'
          ? [
              s.room,
              t('teacher_week.students', { count: tt.students ?? 0 }),
              tt.substitute ? t('teacher_week.substitute_for', { teacher: tt.class_teacher ?? '' }) : null,
              practice,
            ]
          : [s.room, s.teacher, my.planned ?? my.topic, practice];
    return {
      id: s.id,
      date: s.date,
      start: s.start,
      end: s.end,
      title: s.class_name,
      lines,
      colorKey: s.class_id,
      cancelled: s.status === 'cancelled',
      conflict: !!tt.conflict,
      onPress: onOpen ? () => onOpen(s) : undefined,
      testID: `${variant === 'centre' ? 'ttg' : variant === 'teacher' ? 'twg' : 'msg'}-${s.id}`,
    };
  });
  return <WeekGrid week={week} today={today} items={items} onAdd={onAdd} />;
}

const styles = StyleSheet.create({
  table: { flexDirection: 'row', backgroundColor: '#fff', borderWidth: 1, borderColor: palette.line, borderRadius: 12, overflow: 'hidden' },
  headRow: { flexDirection: 'row', height: 52, borderBottomWidth: 1, borderBottomColor: palette.line, backgroundColor: palette.canvas },
  headCell: { flex: 1, minWidth: DAY_MIN_W, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: palette.line },
  headToday: { backgroundColor: palette.brandSoft },
  hourLabel: { position: 'absolute', right: 6, marginTop: 2, color: palette.muted, fontSize: 11 },
  dayCol: { flex: 1, minWidth: DAY_MIN_W, borderLeftWidth: 1, borderLeftColor: palette.line, position: 'relative' },
  hourLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: palette.line },
  addCell: { position: 'absolute', left: 0, right: 0, height: HOUR_H, borderTopWidth: 1, borderTopColor: palette.line, alignItems: 'center', justifyContent: 'center' },
  block: { position: 'absolute', paddingHorizontal: 2 },
  blockInner: { flex: 1, borderRadius: 6, borderLeftWidth: 3, paddingHorizontal: 6, paddingVertical: 3, overflow: 'hidden', gap: 1 },
  blockLine: { color: palette.muted, fontSize: 11, lineHeight: 14 },
});
