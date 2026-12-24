import { router, useFocusEffect } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, List, SegmentedButtons } from 'react-native-paper';

import { formatSchedule, listClasses } from '@/api/classes';
import { useActive } from '@/auth/AuthProvider';
import { ChipFilter, countActive, FilterBar } from '@/components/filters';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { distinctOptions, matchesSearch, timingOf, type Timing } from '@/lib/filters';
import { formatDate } from '@/lib/format';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { languagesOf, levelLabel, withLevel } from '@/lib/levels';
import { CourseStatusChip } from '@/features/classes/CourseStatusChip';
import { useRight } from '@/features/staff/useRights';
import { LevelsEditor } from './LevelsEditor';
import { LanguageFilter } from '@/features/common/LanguageFilter';
import { LazyIntakeBoard as IntakeBoard } from '@/features/intakes/LazyIntakeBoard';

export function StaffClasses() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const canCreate = useRight('classes');
  const [view, setView] = useState<'classes' | 'intakes' | 'levels'>('classes');
  const state = useAsync(() => listClasses(centreId!), [centreId], !!centreId);
  useReloadOnReturn(state.reload, useFocusEffect);
  const [lang, setLang] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [level, setLevel] = useState<string | null>(null);
  const [timing, setTiming] = useState<Timing | null>(null);
  const [teacher, setTeacher] = useState<string | null>(null);
  const all = useMemo(() => state.data ?? [], [state.data]);
  const levelOptions = useMemo(
    () => distinctOptions(all.filter((c) => !lang || (c.level?.language ?? 'de') === lang), (c) => ({ value: c.level_id, label: levelLabel(t, c.level) })),
    [all, lang, t],
  );
  const teacherOptions = useMemo(() => [...distinctOptions(all, (c) => ({ value: c.teacher_id, label: c.teacher?.full_name })), ...(all.some((c) => !c.teacher_id) ? [{ value: '__none', label: t('filters.no_teacher') }] : [])], [all, t]);
  const shown = all.filter(
    (c) =>
      (!lang || (c.level?.language ?? 'de') === lang) &&
      (!level || c.level_id === level) &&
      (!timing || timingOf(c.start_date, c.end_date) === timing) &&
      (!teacher || (teacher === '__none' ? !c.teacher_id : c.teacher_id === teacher)) &&
      matchesSearch(q, c.name, levelLabel(t, c.level), c.teacher?.full_name, c.room),
  );
  const active = countActive(lang, level, timing, teacher);
  const reset = () => {
    setLang(null);
    setLevel(null);
    setTiming(null);
    setTeacher(null);
    setQ('');
  };
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="classes-screen">
      <SegmentedButtons
        value={view}
        onValueChange={(v) => setView(v as typeof view)}
        buttons={[
          { value: 'classes', label: t('classes.title') },
          { value: 'intakes', label: t('intake.tab'), testID: 'classes-intakes' },
          { value: 'levels', label: t('prices.levels_and_prices'), testID: 'classes-levels' },
        ]}
      />
      {view === 'classes' ? (
        <>
          {canCreate ? <Button mode="contained" icon="plus" testID="classes-new" onPress={() => router.push('/class/new')} style={{ alignSelf: 'flex-start' }}>
            {t('classes.new')}
          </Button> : null}
          <AsyncView state={state}>
            {(rows) =>
              rows.length === 0 ? (
                <EmptyState title={t('classes.no_classes')} hint={t('classes.no_classes_hint')} />
              ) : (
                <>
                  <FilterBar
                    testID="classes-filters"
                    placeholder={t('filters.search_classes')}
                    search={q}
                    onSearch={setQ}
                    active={active}
                    onReset={reset}
                    resultText={t('filters.results', { count: shown.length, total: rows.length })}
                  >
                    <LanguageFilter languages={languagesOf(rows.map((c) => ({ language: c.level?.language ?? 'de' })))} value={lang} onChange={(v) => { setLang(v); setLevel(null); }} testID="classes-lang" />
                    <ChipFilter label={t('common.level')} testID="classes-filter-level" value={level} onChange={setLevel} options={levelOptions} />
                    <ChipFilter
                      label={t('common.status')}
                      testID="classes-filter-timing"
                      value={timing}
                      onChange={setTiming}
                      options={(['running', 'upcoming', 'past'] as const).map((v) => ({ value: v, label: t(`filters.class_timing.${v}`), count: rows.filter((c) => timingOf(c.start_date, c.end_date) === v).length }))}
                    />
                    <ChipFilter label={t('filters.teacher')} testID="classes-filter-teacher" value={teacher} onChange={setTeacher} options={teacherOptions} />
                  </FilterBar>
                  {shown.length === 0 ? <EmptyState title={t('filters.no_match')} hint={t('filters.no_match_hint')} icon="filter-remove-outline" /> : null}
                  {shown.map((c) => (
                    <List.Item
                      key={c.id}
                      testID={`class-row-${c.id}`}
                      title={withLevel(levelLabel(t, c.level), c.name)}
                      description={`${c.teacher?.full_name ?? '–'} · ${c.room ?? ''} · ${formatSchedule(c.schedule)} · ${formatDate(c.start_date)} → ${formatDate(c.end_date)} · ${t('classes.students_count', { count: c.enrolments?.[0]?.count ?? 0 })}`}
                      descriptionNumberOfLines={3}
                      left={(p) => <List.Icon {...p} icon="google-classroom" />}
                      right={() => <CourseStatusChip start={c.start_date} end={c.end_date} />}
                      onPress={() => router.push(`/class/${c.id}`)}
                    />
                  ))}
                </>
              )
            }
          </AsyncView>
        </>
      ) : view === 'intakes' ? (
        <IntakeBoard centreId={centreId!} />
      ) : (
        <>
          <Button icon="cash" mode="contained-tonal" style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/level-prices')} testID="classes-level-prices">{t('prices.open')}</Button>
          <LevelsEditor centreId={centreId!} editable={role === 'owner'} />
        </>
      )}
    </Screen>
  );
}
