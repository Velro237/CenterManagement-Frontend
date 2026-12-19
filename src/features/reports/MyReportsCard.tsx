import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, HelperText, List } from 'react-native-paper';

import { myReports, printReports } from '@/api/reports';
import { useModule } from '@/auth/AuthProvider';
import { formatDate } from '@/lib/format';
import { openUrl } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Signed reports of the student (or, for a parent, of the child). Hidden without the module or without reports. */
export function MyReportsCard({ centreId, studentId }: { centreId: string; studentId?: string }) {
  const { t } = useTranslation();
  const on = useModule('reports');
  const state = useAsync(() => myReports(centreId, studentId), [centreId, studentId], on);
  const [error, setError] = useState<string | null>(null);
  if (!on || !state.data?.length) return null;
  return (
    <Card mode="outlined" testID="my-reports">
      <Card.Title title={t('reports.mine')} />
      {state.data.slice(0, 6).map((r) => (
        <List.Item
          key={r.id}
          testID={`my-report-${r.id}`}
          title={`${r.class_name} · ${r.period_label}`}
          description={formatDate(r.issued_at)}
          left={(p) => <List.Icon {...p} icon="file-document-outline" />}
          onPress={async () => {
            setError(null);
            try {
              await openUrl((await printReports([r.id])).url);
            } catch (e) {
              setError(errorText(t, e));
            }
          }}
        />
      ))}
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </Card>
  );
}
