import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, List, TextInput } from 'react-native-paper';

import { BIN_PAGE, listDeleted, restoreRow, restoreSummary } from '@/api/gaps';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { formatDateTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Owner: deleted entries per kind; restoring asks for a reason (kept in the audit log). */
export default function RestoreScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const summary = useAsync(() => restoreSummary(centreId!), [centreId], !!centreId);
  const [table, setTable] = useState<string | null>(null);
  return (
    <Screen testID="restore-screen" refreshing={summary.loading} onRefresh={summary.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('restore.title') }} />
      <AsyncView state={summary}>
        {(rows) =>
          table ? (
            <>
              <Button icon="arrow-left" onPress={() => setTable(null)} style={{ alignSelf: 'flex-start' }}>
                {t('restore.back')}
              </Button>
              <DeletedList key={table} centreId={centreId!} table={table} onRestored={() => void summary.reload()} />
            </>
          ) : rows.length === 0 ? (
            <EmptyState icon="delete-empty-outline" title={t('restore.empty')} />
          ) : (
            <>
              <HelperText type="info">{t('restore.hint')}</HelperText>
              {rows.map((r) => (
                <List.Item
                  key={r.table}
                  testID={`restore-table-${r.table}`}
                  title={t(`restore.table.${r.table}`, { defaultValue: r.table })}
                  description={t('restore.count', { count: r.count })}
                  left={(p) => <List.Icon {...p} icon="delete-restore" />}
                  onPress={() => setTable(r.table)}
                />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}

function DeletedList({ centreId, table, onRestored }: { centreId: string; table: string; onRestored: () => void }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const rows = useAsync(() => listDeleted(table, centreId, page), [table, centreId, page]);
  const [open, setOpen] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const a = useAction();
  return (
    <AsyncView state={rows}>
      {(list) => (
        <>
          {list.length === 0 ? <EmptyState title={t('restore.empty')} /> : null}
          {list.map((r) => (
            <Card key={r.id} mode="outlined" testID={`restore-row-${r.id}`}>
              <Card.Title
                title={r.label ?? r.id}
                titleNumberOfLines={2}
                subtitle={[formatDateTime(r.deleted_at), r.deleted_by ? t('restore.by', { name: r.deleted_by }) : null].filter(Boolean).join(' · ')}
              />
              {open === r.id ? (
                <Card.Content style={{ gap: 8 }}>
                  <TextInput dense mode="outlined" label={t('restore.reason')} value={reason} onChangeText={setReason} testID="restore-reason" />
                  {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
                  <Row>
                    <Button onPress={() => setOpen(null)}>{t('common.cancel')}</Button>
                    <Button
                      mode="contained"
                      icon="restore"
                      testID="restore-confirm"
                      disabled={reason.trim().length < 3 || a.busy}
                      loading={a.busy}
                      onPress={async () => {
                        const ok = await a.run(async () => {
                          await restoreRow(table, r.id, reason);
                          return true;
                        });
                        if (ok) {
                          setOpen(null);
                          setReason('');
                          void rows.reload();
                          onRestored();
                        }
                      }}
                    >
                      {t('restore.restore')}
                    </Button>
                  </Row>
                </Card.Content>
              ) : (
                <Card.Actions>
                  <Button icon="restore" testID={`restore-open-${r.id}`} onPress={() => setOpen(r.id)}>
                    {t('restore.restore')}
                  </Button>
                </Card.Actions>
              )}
            </Card>
          ))}
          <Row>
            {page > 0 ? <Button onPress={() => setPage(page - 1)}>{t('cases.prev')}</Button> : null}
            {list.length === BIN_PAGE ? <Button onPress={() => setPage(page + 1)}>{t('common.next')}</Button> : null}
          </Row>
        </>
      )}
    </AsyncView>
  );
}
