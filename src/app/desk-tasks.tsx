import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { closeAbsenceAlert, completeDeskTask, listAbsenceAlerts, listDeskTasks } from '@/api/parents';
import { useActive } from '@/auth/AuthProvider';
import { EmptyState, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { openUrl } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Front desk: meeting requests (tasks) and open absence alerts. */
export default function DeskTasksScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const [done, setDone] = useState(false);
  const tasks = useAsync(() => listDeskTasks(centreId!, done ? 'done' : 'open'), [centreId, done], !!centreId);
  const alerts = useAsync(() => listAbsenceAlerts(centreId!, 'open'), [centreId], !!centreId);
  const [closing, setClosing] = useState<{ kind: 'task' | 'alert'; id: string } | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const reload = async () => {
    await Promise.all([tasks.reload(), alerts.reload()]);
  };
  const submit = async () => {
    if (!closing) return;
    setError(null);
    try {
      if (closing.kind === 'task') await completeDeskTask(closing.id, note.trim());
      else await closeAbsenceAlert(closing.id, note.trim() || null);
      setClosing(null);
      setNote('');
      await reload();
    } catch (e) {
      setError(errorText(t, e));
    }
  };
  const taskRows = tasks.data?.items ?? [];
  const alertRows = (alerts.data ?? []).filter((a) => a.status === 'open');
  return (
    <Screen testID="desk-tasks" refreshing={tasks.loading} onRefresh={reload}>
      <Stack.Screen options={{ headerShown: true, title: t('desk.title') }} />
      <Row>
        <Chip testID="tasks-open" selected={!done} onPress={() => setDone(false)}>
          {t('desk.open')}
        </Chip>
        <Chip testID="tasks-done" selected={done} onPress={() => setDone(true)}>
          {t('desk.done')}
        </Chip>
      </Row>
      <SectionTitle>{t('desk.meetings')}</SectionTitle>
      {!tasks.loading && taskRows.length === 0 ? <EmptyState title={t('desk.no_tasks')} icon="check-all" /> : null}
      {taskRows.map((k) => (
        <Card key={k.id} mode="outlined" testID={`task-${k.id}`} style={{ marginBottom: 8 }}>
          <Card.Title
            title={k.student}
            subtitle={`${formatDateTime(k.created_at)} · ${k.by_parent ? t('desk.by_parent', { name: k.requested_by ?? '' }) : (k.requested_by ?? '')}`}
            right={() => (k.alert ? <StatusChip label={t('desk.absences', { count: k.alert.absences, days: k.alert.window_days })} color="#C62828" /> : null)}
          />
          <Card.Content>
            {k.note ? <Text>« {k.note} »</Text> : null}
            {k.guardians.map((g, i) => (
              <Text key={i}>{`${g.full_name} (${t(`parents.relation.${g.relation}`)}) ${g.phone ?? ''}`}</Text>
            ))}
            {k.result_note ? <Text>{`${t('desk.result')}: ${k.result_note}`}</Text> : null}
          </Card.Content>
          {k.status === 'open' ? (
            <Card.Actions>
              {k.guardians[0]?.phone ? (
                <Button icon="phone" onPress={() => openUrl(`tel:${k.guardians[0].phone}`)}>
                  {t('desk.call')}
                </Button>
              ) : null}
              <Button mode="contained" testID={`task-done-${k.id}`} onPress={() => setClosing({ kind: 'task', id: k.id })}>
                {t('desk.mark_done')}
              </Button>
            </Card.Actions>
          ) : null}
        </Card>
      ))}
      {!done ? (
        <>
          <SectionTitle>{t('desk.alerts')}</SectionTitle>
          {alertRows.length === 0 ? <Text>{t('desk.no_alerts')}</Text> : null}
          {alertRows.map((a) => (
            <Card key={a.id} mode="outlined" testID={`alert-${a.id}`} style={{ marginBottom: 8 }}>
              <Card.Title
                title={a.student}
                subtitle={`${t('desk.absences', { count: a.absences, days: a.window_days })} · ${t('desk.guardians', { count: a.guardians })}`}
              />
              <Card.Actions>
                <Button testID={`alert-close-${a.id}`} onPress={() => setClosing({ kind: 'alert', id: a.id })}>
                  {t('desk.close_alert')}
                </Button>
              </Card.Actions>
            </Card>
          ))}
        </>
      ) : null}
      <Portal>
        <Dialog visible={!!closing} onDismiss={() => setClosing(null)}>
          <Dialog.Title>{closing?.kind === 'task' ? t('desk.mark_done') : t('desk.close_alert')}</Dialog.Title>
          <Dialog.Content>
            <TextInput testID="task-note" label={t('desk.result_label')} value={note} onChangeText={setNote} maxLength={500} multiline />
            {closing?.kind === 'task' ? <HelperText type="info">{t('desk.result_hint')}</HelperText> : null}
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setClosing(null)}>{t('common.cancel')}</Button>
            <Button testID="task-confirm" onPress={submit}>
              {t('common.confirm')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Screen>
  );
}
