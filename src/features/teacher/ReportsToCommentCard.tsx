import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, List } from 'react-native-paper';

import { reportsToComment } from '@/api/teaching';
import { useActive, useModule } from '@/auth/AuthProvider';
import { useAsync } from '@/lib/useAsync';

/** Teacher home: end-of-course report drafts that still need the teacher's comment. */
export function ReportsToCommentCard() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const reportsOn = useModule('reports');
  const state = useAsync(() => reportsToComment(centreId!), [centreId], !!centreId && reportsOn);
  if (!reportsOn || !state.data?.length) return null;
  return (
    <Card mode="outlined" testID="reports-to-comment">
      <Card.Title title={t('teacher_reports.title')} subtitle={t('teacher_reports.hint')} subtitleNumberOfLines={2} left={(p) => <List.Icon {...p} icon="file-document-edit-outline" />} />
      <Card.Content>
        {state.data.map((r) => (
          <List.Item
            key={r.class_id}
            testID={`rtc-${r.class_id}`}
            title={r.class_name}
            description={t('teacher_reports.line', { count: r.without_comment, total: r.drafts })}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => router.push(`/reports/${r.class_id}`)}
          />
        ))}
      </Card.Content>
    </Card>
  );
}
