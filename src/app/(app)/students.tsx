import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Platform, StyleSheet, View } from 'react-native';
import { Button, FAB, List } from 'react-native-paper';

import { listClasses, listLevels } from '@/api/classes';
import { listStudentsFiltered, NO_STUDENT_FILTER, type StudentFilter } from '@/api/listFilters';
import { listStudentBalances } from '@/api/students';
import type { StudentRow } from '@/api/types';
import { useActive } from '@/auth/AuthProvider';
import { ChipFilter, countActive, FilterBar } from '@/components/filters';
import { Avatar, EmptyState, ErrorView, Loading, StatusChip } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { distinctOptions } from '@/lib/filters';
import { levelLabel, withLevel } from '@/lib/levels';
import { usePages } from '@/lib/usePages';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { formatXAF } from '@/lib/format';
import { MAX_CONTENT_WIDTH, palette, radius, shadow } from '@/theme';
import { useRights } from '@/features/staff/useRights';

export default function StudentsTab() {
  const { centreId } = useActive();
  return <StudentDirectory key={centreId} centreId={centreId} />;
}

function StudentDirectory({ centreId }: { centreId: string | null }) {
  const { t } = useTranslation();
  const rights = useRights();
  const canCreate = rights.students;
  const seeFinance = rights.finance || rights.payments || rights.fees;
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilterState] = useState<StudentFilter>(NO_STUDENT_FILTER);
  const applySearch = useCallback((value: string) => {
    setQuery(value.trim());
  }, []);
  useEffect(() => {
    if (search.trim() === query) return;
    const timer = setTimeout(() => applySearch(search), 250);
    return () => clearTimeout(timer);
  }, [search, query, applySearch]);
  const effective = seeFinance ? filter : { ...filter, pay: null };
  const { state, rows, hasMore, loadingMore, moreError, loadMore } = usePages<StudentRow>(
    (page) => listStudentsFiltered(centreId!, query, effective, page), [centreId, query, effective], !!centreId, (s) => s.student_id,
  );
  useReloadOnReturn(state.reload, useFocusEffect);
  const classes = useAsync(() => listClasses(centreId!), [centreId], !!centreId);
  const levels = useAsync(() => listLevels(centreId!), [centreId], !!centreId);
  useReloadOnReturn(classes.reload, useFocusEffect);
  useReloadOnReturn(levels.reload, useFocusEffect);
  const classOptions = useMemo(
    () => [{ value: '__all', label: t('common.all') }, ...(classes.data ?? []).filter((c) => c.status !== 'finished' && (!filter.levelId || filter.levelId === c.level_id)).map((c) => ({ value: c.id, label: withLevel(levelLabel(t, c.level), c.name) }))],
    [classes.data, filter.levelId, t],
  );
  const levelOptions = useMemo(() => levels.data?.length ? levels.data.map((l) => ({ value: l.id, label: levelLabel(t, l) })) : distinctOptions(classes.data ?? [], (c) => ({ value: c.level_id, label: levelLabel(t, c.level) })), [levels.data, classes.data, t]);
  const setFilter = (patch: Partial<StudentFilter>) => {
    setFilterState((f) => ({ ...f, ...patch }));
  };
  const active = countActive(filter.status, filter.classId, filter.levelId, effective.pay);

  const ids = rows.map((r) => r.student_id).join(',');
  const balances = useAsync(() => listStudentBalances(centreId!, ids ? ids.split(',') : []), [centreId, ids], !!centreId && !!ids && !!seeFinance);

  useReloadOnReturn(balances.reload, useFocusEffect);
  return (
    <View style={styles.root}>
      <View style={styles.inner}>
        <FilterBar
          testID="students-filters"
          searchTestID="students-search"
          placeholder={t('students.search_placeholder')}
          search={search}
          onSearch={(value) => {
            setSearch(value);
            if (!value.trim()) applySearch('');
          }}
          onSubmit={() => applySearch(search)}
          active={active}
          onReset={() => setFilter(NO_STUDENT_FILTER)}
          resultText={state.data ? `${t('students.count', { count: rows.length })}${hasMore ? '+' : ''}` : undefined}
        >
          <ChipFilter
            label={t('common.status')}
            testID="students-filter-status"
            value={filter.status}
            onChange={(v) => setFilter({ status: v })}
            options={(['active', 'invited', 'suspended'] as const).map((v) => ({ value: v, label: t(`staff.status.${v}`) }))}
          />
          <ChipFilter label={t('common.level')} testID="students-filter-level" value={filter.levelId} onChange={(v) => setFilter({ levelId: v, classId: null })} options={levelOptions} />
          <Picker
            label={t('common.class')}
            testID="students-filter-class"
            value={filter.classId ?? '__all'}
            options={classOptions}
            onChange={(v) => setFilter({ classId: v === '__all' ? null : v })}
          />
          {seeFinance ? <ChipFilter
            label={t('filters.payment_state')}
            testID="students-filter-pay"
            value={filter.pay}
            onChange={(v) => setFilter({ pay: v })}
            options={(['overdue', 'open', 'paid'] as const).map((v) => ({ value: v, label: t(`filters.pay.${v}`) }))}
          /> : null}
        </FilterBar>
        {state.error ? <ErrorView error={state.error} onRetry={state.reload} /> : null}
        {!state.data && !state.error ? <Loading /> : null}
        {state.data ? (
          <FlatList
            style={styles.list}
            data={rows}
            keyExtractor={(s) => s.student_id}
            // low-end Android: render little up front, recycle off-screen rows
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            onRefresh={state.reload}
            refreshing={state.loading}
            ListEmptyComponent={active || query ? <EmptyState title={t('filters.no_match')} hint={t('filters.no_match_hint')} icon="filter-remove-outline" /> : <EmptyState title={t('students.empty')} hint={t('students.empty_hint')} icon="account-search" />}
            renderItem={({ item }) => {
              const b = balances.data?.[item.student_id];
              return (
                <List.Item
                  testID={`student-row-${item.student_id}`}
                  title={item.full_name}
                  titleStyle={styles.name}
                  description={[item.student_number, item.classes || t('students.no_class'), item.phone].filter(Boolean).join(' · ')}
                  descriptionNumberOfLines={2}
                  left={() => <View style={styles.avatar}><Avatar name={item.full_name} path={item.avatar_path} size={42} /></View>}
                  right={() => (
                    <View style={styles.right}>
                      {item.status && item.status !== 'active' ? <StatusChip label={t(`students.status.${item.status}`, { defaultValue: item.status })} color={palette.muted} /> : null}
                      {b && b.overdue_amount > 0 ? (
                        <StatusChip label={t('students.overdue_short', { amount: formatXAF(b.overdue_amount) })} color={palette.danger} />
                      ) : b && b.balance <= 0 ? (
                        <StatusChip label={t('students.paid_up')} color={palette.success} />
                      ) : null}
                    </View>
                  )}
                  onPress={() => router.push(`/student/${item.student_id}`)}
                  style={styles.item}
                />
              );
            }}
            ListFooterComponent={
              hasMore && rows.length > 0 ? (
                moreError ? <ErrorView error={moreError} onRetry={loadMore} /> : <Button loading={loadingMore} disabled={loadingMore || state.loading} onPress={() => void loadMore()} style={styles.more}>
                  {t('common.load_more')}
                </Button>
              ) : undefined
            }
          />
        ) : null}
      </View>
      {canCreate ? <FAB testID="students-add" icon="plus" style={styles.fab} label={t('students.new')} onPress={() => router.push('/student/new')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  inner: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', padding: 12, gap: 8 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
  more: { margin: 12 },
  list: { backgroundColor: '#FFFFFF', borderRadius: radius.lg, ...shadow },
  item: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.line },
  name: { fontWeight: '600' },
  avatar: { justifyContent: 'center', marginLeft: 8 },
  right: { justifyContent: 'center', alignItems: 'flex-end', gap: 4 },
});
