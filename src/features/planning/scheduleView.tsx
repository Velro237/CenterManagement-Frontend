import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';

import { Loading } from '@/components/ui';
import type { SessionWeekGrid } from '@/features/planning/WeekGrid';

const Grid = lazy(() => import('@/features/planning/WeekGrid').then((m) => ({ default: m.SessionWeekGrid })));

/** Week table (Monday to Sunday × hours), loaded when first shown so it stays out of the first download. */
export function WeekGrid(props: React.ComponentProps<typeof SessionWeekGrid>) {
  return (
    <Suspense fallback={<Loading />}>
      <Grid {...props} />
    </Suspense>
  );
}

export type ScheduleView = 'grid' | 'list';
const VIEW_KEY = 'schedule_view';

/** "Table" or "list" for the week screens; remembered on the device, table by default on wide screens. */
export function useScheduleView(): [ScheduleView, (v: ScheduleView) => void] {
  const { width } = useWindowDimensions();
  const [view, setView] = useState<ScheduleView>(width >= 700 ? 'grid' : 'list');
  useEffect(() => {
    AsyncStorage.getItem(VIEW_KEY)
      .then((v) => {
        if (v === 'grid' || v === 'list') setView(v);
      })
      .catch(() => undefined);
  }, []);
  const change = (v: ScheduleView) => {
    setView(v);
    AsyncStorage.setItem(VIEW_KEY, v).catch(() => undefined);
  };
  return [view, change];
}

export function ScheduleViewToggle({ value, onChange }: { value: ScheduleView; onChange: (v: ScheduleView) => void }) {
  const { t } = useTranslation();
  return (
    <SegmentedButtons
      density="small"
      style={{ alignSelf: 'flex-start', minWidth: 260 }}
      value={value}
      onValueChange={(v) => onChange(v as ScheduleView)}
      buttons={[
        { value: 'grid', label: t('sched.view_grid'), icon: 'table-large', testID: 'view-grid' },
        { value: 'list', label: t('sched.view_list'), icon: 'format-list-bulleted', testID: 'view-list' },
      ]}
    />
  );
}
