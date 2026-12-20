import { router, useFocusEffect } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Platform, StyleSheet, View } from 'react-native';
import { Button, FAB, List, Searchbar, Text } from 'react-native-paper';

import { listStudentBalances, listStudents } from '@/api/students';
import type { StudentRow } from '@/api/types';
import { useActive } from '@/auth/AuthProvider';
import { Avatar, EmptyState, ErrorView, Loading, StatusChip } from '@/components/ui';
import { PAGE_SIZE } from '@/config';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { formatXAF } from '@/lib/format';
import { MAX_CONTENT_WIDTH, palette, radius, shadow } from '@/theme';
import { useRight } from '@/features/staff/useRights';

export default function StudentsTab() {
  const { t } = useTranslation();
  const canCreate = useRight('students');
  const { centreId } = useActive();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [extra, setExtra] = useState<StudentRow[]>([]);
  const state = useAsync(() => listStudents(centreId!, query, 0), [centreId, query], !!centreId);
  useReloadOnReturn(state.reload, useFocusEffect);

  const loadMore = async () => {
    const next = page + 1;
    const rows = await listStudents(centreId!, query, next);
    setExtra((e) => [...e, ...rows]);
    setPage(next);
  };
  const rows = [...(state.data ?? []), ...extra];
  const ids = rows.map((r) => r.student_id).join(',');
  const balances = useAsync(() => listStudentBalances(centreId!, ids ? ids.split(',') : []), [centreId, ids], !!centreId && !!ids);
  const hasMore = (state.data?.length ?? 0) + extra.length >= (page + 1) * PAGE_SIZE;

  return (
    <View style={styles.root}>
      <View style={styles.inner}>
        <Searchbar
          testID="students-search"
          placeholder={t('students.search_placeholder')}
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => {
            setExtra([]);
            setPage(0);
            setQuery(search);
          }}
          onClearIconPress={() => {
            setSearch('');
            setQuery('');
          }}
        />
        {state.error ? <ErrorView error={state.error} onRetry={state.reload} /> : null}
        {!state.data && !state.error ? <Loading /> : null}
        {state.data ? (
          <Text variant="bodySmall" style={styles.count} testID="students-count">
            {t('students.count', { count: rows.length })}
            {hasMore ? '+' : ''}
          </Text>
        ) : null}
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
            ListEmptyComponent={<EmptyState title={t('students.empty')} hint={t('students.empty_hint')} icon="account-search" />}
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
                <Button onPress={() => void loadMore()} style={styles.more}>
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
  count: { color: palette.muted, marginLeft: 4 },
  list: { backgroundColor: '#FFFFFF', borderRadius: radius.lg, ...shadow },
  item: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.line },
  name: { fontWeight: '600' },
  avatar: { justifyContent: 'center', marginLeft: 8 },
  right: { justifyContent: 'center', alignItems: 'flex-end', gap: 4 },
});
