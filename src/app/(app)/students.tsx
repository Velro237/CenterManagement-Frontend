import React from 'react';
import { useTranslation } from 'react-i18next';

import { EmptyState, Screen } from '@/components/ui';

export default function StudentsTab() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState title={t('tabs.students')} hint={t('empty.generic')} />
    </Screen>
  );
}
