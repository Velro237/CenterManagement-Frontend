import React from 'react';
import { useTranslation } from 'react-i18next';

import { EmptyState, Screen } from '@/components/ui';

export default function ClassesTab() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState title={t('tabs.classes')} hint={t('empty.generic')} />
    </Screen>
  );
}
