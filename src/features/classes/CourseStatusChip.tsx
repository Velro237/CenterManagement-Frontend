import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { StatusChip } from '@/components/ui';
import { timingOf } from '@/lib/filters';
import { palette } from '@/theme';

const COLOR = { upcoming: palette.info, running: palette.success, past: palette.muted };

/** Planned, running or finished: always from the course dates, never from a stored status. */
export function CourseStatusChip({ start, end, testID }: { start: string | null | undefined; end: string | null | undefined; testID?: string }) {
  const { t } = useTranslation();
  const timing = timingOf(start, end);
  return (
    <View testID={testID} style={{ justifyContent: 'center' }}>
      <StatusChip label={t(`filters.class_timing.${timing}`)} color={COLOR[timing]} />
    </View>
  );
}
