import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Text } from 'react-native-paper';

import { listAbsenceAlerts, listDeskTasks } from '@/api/parents';
import { useActive, useModule, useSetting } from '@/auth/AuthProvider';
import { useAsync } from '@/lib/useAsync';

/** Staff home: open meeting requests and absence alerts. Hidden when neither parents nor an absence threshold is used. */
export function DeskTasksCard() {
  const { centreId } = useActive();
  const parents = useModule('parents');
  const threshold = useSetting<number | null>('absence_alert_count', null);
  if (!centreId || (!parents && threshold == null)) return null;
  return <DeskTasksCardInner centreId={centreId} />;
}

function DeskTasksCardInner({ centreId }: { centreId: string }) {
  const { t } = useTranslation();
  const state = useAsync(
    async () => {
      const [tasks, alerts] = await Promise.all([listDeskTasks(centreId, 'open', 1), listAbsenceAlerts(centreId, 'open', 100)]);
      return { tasks: tasks.total, alerts: alerts.filter((a) => a.status === 'open').length };
    },
    [centreId],
  );
  const d = state.data;
  if (!d) return null;
  return (
    <Card mode="outlined" testID="desk-tasks-card" style={{ marginVertical: 8 }}>
      <Card.Title title={t('desk.title')} />
      <Card.Content>
        <Text testID="desk-tasks-count">{t('desk.summary', { tasks: d.tasks, alerts: d.alerts })}</Text>
      </Card.Content>
      <Card.Actions>
        <Button testID="desk-tasks-open" onPress={() => router.push('/desk-tasks')}>
          {t('common.see_all')}
        </Button>
      </Card.Actions>
    </Card>
  );
}
