import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, List } from 'react-native-paper';

import { contractPdf, listMyContracts } from '@/api/staff';
import { formatDate } from '@/lib/format';
import { openUrlFrom } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';

/** Staff see their own signed contracts on the profile page (PDF). Nothing shown when there is none. */
export function MyContractsCard() {
  const { t } = useTranslation();
  const state = useAsync(() => listMyContracts(), []);
  const rows = state.data ?? [];
  if (!rows.length) return null;
  return (
    <Card mode="outlined" testID="my-contracts">
      <Card.Title title={t('contracts.mine')} />
      {rows.map((c) => (
        <List.Item
          key={c.id}
          title={c.title}
          description={[c.centre?.name, c.signed_on ? t('contracts.signed_on', { date: formatDate(c.signed_on) }) : null].filter(Boolean).join(' · ')}
          left={(p) => <List.Icon {...p} icon="file-sign" />}
          right={() => (
            <Button compact icon="file-pdf-box" onPress={() => void openUrlFrom(async () => (await contractPdf(c.id)).url)} testID={`my-contract-pdf-${c.id}`}>
              PDF
            </Button>
          )}
        />
      ))}
    </Card>
  );
}
