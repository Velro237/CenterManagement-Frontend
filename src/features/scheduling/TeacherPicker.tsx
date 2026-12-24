import type { TFunction } from 'i18next';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HelperText } from 'react-native-paper';

import { formatMinutes } from '@/api/planning';
import { type Conflict, substituteOptions, teacherOptions, type TeacherOption } from '@/api/scheduling';
import type { ScheduleSlot } from '@/api/types';
import { Picker } from '@/features/common/Picker';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { conflictLine, conflictWhen, slotsText } from './ConflictDialog';

const timeRe = /^\d{2}:\d{2}$/;
const MARK = { free: '✓', unavailable: '⚠', busy: '✕' } as const;

/** Why somebody cannot take the course; for a clash the course and its times (the name stands above). */
function reasonText(t: TFunction, conflicts: Conflict[]): string {
  const lines = conflicts.map((c) => {
    if (c.type !== 'teacher') return conflictLine(t, c);
    const when = conflictWhen(c);
    return t('teachers.busy_with', { class: [c.class_name, c.centre].filter(Boolean).join(' · '), when });
  });
  const more = lines.length - 2;
  return [...lines.slice(0, 2), ...(more > 0 ? [t('teachers.more', { count: more })] : [])].join(' · ');
}

/** The lines under a name: state, agreed hours, lessons already given, what else to know. */
export function teacherOptionText(t: TFunction, o: TeacherOption): string {
  return [
    o.conflicts.length ? reasonText(t, o.conflicts) : t('teachers.free'),
    `${t('teachers.hours')}: ${o.hours.length ? slotsText(o.hours) : t('teachers.no_hours')}`,
    o.courses
      ? `${t('teachers.lessons')}: ${
          o.courses.length
            ? `${o.courses.map((c) => `${c.name}${c.centre ? ` (${c.centre})` : ''} ${slotsText(c.schedule)}`).join('; ')} · ${t('planning.week_hours', { hours: formatMinutes(o.week_minutes ?? 0) })}`
            : t('teachers.no_lessons')
        }${o.contract_hours ? ` / ${t('teachers.contract_hours', { hours: Number(o.contract_hours) })}` : ''}`
      : null,
    o.contract_end ? t('teachers.contract_end', { date: formatDate(o.contract_end) }) : null,
    o.absences?.length ? t('teachers.absent', { list: o.absences.map((a) => (a.from === a.to ? formatDate(a.from) : `${formatDate(a.from)}–${formatDate(a.to)}`)).join(', ') }) : null,
  ]
    .filter(Boolean)
    .join('\n');
}

function useDebounced(key: string): string {
  const [v, setV] = useState(key);
  useEffect(() => {
    const h = setTimeout(() => setV(key), 300);
    return () => clearTimeout(h);
  }, [key]);
  return v;
}

function TeacherChoice({
  options,
  loading,
  value,
  onChange,
  onBlocked,
  label,
  none,
  testID,
}: {
  options: TeacherOption[];
  loading: boolean;
  value: string;
  onChange: (id: string) => void;
  onBlocked?: (blocked: boolean) => void;
  label: string;
  none?: string;
  testID: string;
}) {
  const { t } = useTranslation();
  const current = options.find((o) => o.id === value);
  const blocked = current?.state === 'busy';
  useEffect(() => onBlocked?.(blocked), [blocked, onBlocked]);
  return (
    <>
      <Picker
        testID={testID}
        label={label}
        value={value}
        onChange={onChange}
        descriptionLines={6}
        options={[
          ...(none ? [{ value: '', label: none }] : []),
          ...options.map((o) => ({
            value: o.id,
            label: `${MARK[o.state]} ${o.name}`,
            description: teacherOptionText(t, o),
            // somebody who already teaches at this time cannot be chosen at all
            disabled: o.state === 'busy' && o.id !== value,
          })),
        ]}
      />
      {current && current.state !== 'free' ? (
        <HelperText type="error" testID={`${testID}-warning`}>
          {reasonText(t, current.conflicts)}
        </HelperText>
      ) : current ? (
        <HelperText type="info" testID={`${testID}-hint`}>{t('teachers.free')}</HelperText>
      ) : options.length ? (
        <HelperText type="info" testID={`${testID}-hint`}>{t('teachers.free_count', { count: options.filter((o) => o.state === 'free').length, total: options.length })}</HelperText>
      ) : loading ? null : (
        <HelperText type="info" testID={`${testID}-empty`}>{t('teachers.none')}</HelperText>
      )}
    </>
  );
}

/** Class teacher of a course: who is free at these times, with agreed hours and lessons, before anything is saved. */
export function TeacherPicker({
  centreId,
  classId,
  schedule,
  start,
  end,
  value,
  onChange,
  onBlocked,
  optional,
  testID = 'class-teacher',
}: {
  centreId: string;
  classId?: string | null;
  schedule: ScheduleSlot[];
  start?: string | null;
  end?: string | null;
  value: string;
  onChange: (id: string) => void;
  /** true while the chosen person teaches elsewhere at these times: saving would be refused */
  onBlocked?: (blocked: boolean) => void;
  optional?: boolean;
  testID?: string;
}) {
  const { t } = useTranslation();
  const valid = schedule.filter((s) => timeRe.test(s.start) && timeRe.test(s.end) && s.end > s.start);
  const key = useDebounced(JSON.stringify([classId ?? null, valid, start ?? null, end ?? null]));
  const opts = useAsync(() => teacherOptions(centreId, { classId, schedule: valid, start, end }), [centreId, key], !!centreId);
  return (
    <TeacherChoice options={opts.data ?? []} loading={opts.loading} value={value} onChange={onChange} onBlocked={onBlocked} label={t('teachers.main')} none={optional ? t('teachers.later') : undefined} testID={testID} />
  );
}

/** Substitute for the coming lessons of a course (weekdays and period as chosen). */
export function SubstitutePicker({
  classId,
  weekdays,
  from,
  to,
  value,
  onChange,
  onBlocked,
}: {
  classId: string;
  weekdays?: number[];
  from?: string | null;
  to?: string | null;
  value: string;
  onChange: (id: string) => void;
  onBlocked?: (blocked: boolean) => void;
}) {
  const { t } = useTranslation();
  const key = useDebounced(JSON.stringify([weekdays ?? [], from ?? null, to ?? null]));
  const opts = useAsync(() => substituteOptions(classId, { weekdays, from, to }), [classId, key]);
  return (
    <>
      <TeacherChoice options={opts.data?.teachers ?? []} loading={opts.loading} value={value} onChange={onChange} onBlocked={onBlocked} label={t('substitute.teacher')} none={t('substitute.none')} testID="sub-teacher" />
      {opts.data ? <HelperText type={opts.data.sessions ? 'info' : 'error'} testID="sub-sessions">{t('substitute.sessions', { count: opts.data.sessions })}</HelperText> : null}
    </>
  );
}
