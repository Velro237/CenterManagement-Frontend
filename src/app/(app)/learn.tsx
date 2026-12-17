import React from 'react';
import { useTranslation } from 'react-i18next';

import { EmptyState, Screen } from '@/components/ui';

export default function LearnTab() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState title={t('tabs.learn')} hint={t('empty.generic')} />
    </Screen>
  );
}
