import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { List } from 'react-native-paper';

import { myCases, stageLabel } from '@/api/cases';
import { SectionTitle } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Student home: own contract and visa files (nothing shown without a file). */
export function MyCasesCard() {
  const { t } = useTranslation();
  const state = useAsync(() => myCases(), []);
  const rows = state.data ?? [];
  if (!rows.length) return null;
  return (
    <>
      <SectionTitle>{t('cases.my_title')}</SectionTitle>
      {rows.map((c) => (
        <List.Item
          key={c.id}
          testID={`my-case-${c.id}`}
          title={c.title}
          description={[
            stageLabel(t, { code: c.stage_code, name: c.stage_name }),
            c.docs_missing ? t('cases.docs_missing', { count: c.docs_missing }) : t('cases.docs_complete'),
            c.next_appointment ? formatDateTime(c.next_appointment) : null,
          ]
            .filter(Boolean)
            .join(' · ')}
          left={(p) => <List.Icon {...p} icon={c.kind === 'visa' ? 'passport' : 'file-sign'} />}
          onPress={() => router.push(`/case/${c.id}`)}
        />
      ))}
    </>
  );
}
