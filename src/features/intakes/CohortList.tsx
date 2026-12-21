import { router, useFocusEffect } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, List, Text } from 'react-native-paper';

import { listCohorts, type CohortView } from '@/api/intakes';
import { AsyncView, EmptyState, Panel, Row, StatusChip } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { levelLabel, withLevel } from '@/lib/levels';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { palette } from '@/theme';

export function CohortList({
  centreId,
  today,
  view,
  search,
  levelIds,
  year,
}: {
  centreId: string;
  today: string;
  view: Exclude<CohortView, 'upcoming'>;
  search: string;
  levelIds: string[] | null;
  year: string;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const state = useAsync(
    async () => ({ page, ...await listCohorts(centreId, { view, today, search, levelIds, year, page }) }),
    [centreId, view, today, search, levelIds, year, page],
  );
  useReloadOnReturn(state.reload, useFocusEffect);
  const history = view === 'history';

  return (
    <AsyncView state={{ ...state, data: state.data?.page === page ? state.data : undefined }}>
      {({ rows, more }) => (
        <>
          {rows.length ? (
            <Panel title={t(`intake.views.${view}`)} icon={history ? 'history' : 'calendar-clock'}>
              {rows.map((cohort) => {
                const count = cohort.enrolments?.[0]?.count;
                const description = [
                  `${formatDate(cohort.start_date)} – ${formatDate(cohort.end_date)}`,
                  cohort.room,
                  cohort.teacher?.full_name,
                  count != null ? t('intake.cohort_students', { count }) : null,
                ].filter(Boolean).join(' · ');
                return (
                  <List.Item
                    key={cohort.id}
                    title={withLevel(levelLabel(t, cohort.level), cohort.name)}
                    titleNumberOfLines={2}
                    description={description}
                    descriptionNumberOfLines={3}
                    testID={`cohort-row-${cohort.id}`}
                    onPress={() => router.push({ pathname: '/class/[id]', params: { id: cohort.id } })}
                    right={() => (
                      <View style={{ alignSelf: 'center' }}>
                        <StatusChip label={t(history ? 'intake.cohort_ended' : 'intake.cohort_running')} color={history ? palette.muted : palette.brand} />
                      </View>
                    )}
                  />
                );
              })}
            </Panel>
          ) : <EmptyState title={t('intake.cohorts_empty')} icon={history ? 'history' : 'calendar-search'} />}
          {(page > 0 || more) && (
            <Row style={{ justifyContent: 'space-between' }}>
              <Button icon="chevron-left" disabled={!page || state.loading} onPress={() => setPage((number) => number - 1)}>{t('common.back')}</Button>
              <Text variant="bodySmall" style={{ color: palette.muted }}>{t('intake.cohort_page', { count: page + 1 })}</Text>
              <Button icon="chevron-right" disabled={!more || state.loading} onPress={() => setPage((number) => number + 1)}>{t('common.next')}</Button>
            </Row>
          )}
        </>
      )}
    </AsyncView>
  );
}
