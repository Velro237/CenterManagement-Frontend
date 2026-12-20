import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable, SegmentedButtons, Text } from 'react-native-paper';

import { getLeaderboard } from '@/api/polish';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { useAsync } from '@/lib/useAsync';

/** Class leaderboard: first name + initial only, weekly or monthly points. */
export default function LeaderboardScreen() {
  const { t } = useTranslation();
  const { classId } = useLocalSearchParams<{ classId: string }>();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const lb = useAsync(() => getLeaderboard(classId, period), [classId, period], !!classId);
  return (
    <Screen testID="leaderboard-screen" refreshing={lb.loading} onRefresh={lb.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('gami.leaderboard') }} />
      <SegmentedButtons
        value={period}
        onValueChange={(v) => setPeriod(v as typeof period)}
        buttons={[
          { value: 'week', label: t('gami.week') },
          { value: 'month', label: t('gami.month') },
        ]}
      />
      {!classId ? <EmptyState title={t('gami.no_class')} icon="trophy-outline" /> : null}
      {classId ? (
      <AsyncView state={lb}>
        {(rows) => (
          <DataTable>
            {rows.map((r, i) => (
              <DataTable.Row key={`${r.name}-${i}`} style={r.me ? { backgroundColor: '#E3F2FD' } : undefined} testID={r.me ? 'leader-me' : 'leader-row'}>
                <DataTable.Cell style={{ flex: 0.4 }}>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</DataTable.Cell>
                <DataTable.Cell style={{ flex: 2 }}>
                  <Text style={{ fontWeight: r.me ? '700' : '400' }}>{r.me ? `${r.name} (${t('gami.you')})` : r.name}</Text>
                </DataTable.Cell>
                <DataTable.Cell numeric>{r.streak > 0 ? `🔥${r.streak}` : ''}</DataTable.Cell>
                <DataTable.Cell numeric>{t('gami.pts', { count: r.points })}</DataTable.Cell>
              </DataTable.Row>
            ))}
          </DataTable>
        )}
      </AsyncView>
      ) : null}
    </Screen>
  );
}
