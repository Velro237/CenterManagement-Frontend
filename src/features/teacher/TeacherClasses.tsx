import React from 'react';
import { useTranslation } from 'react-i18next';

import { EmptyState, Screen } from '@/components/ui';

export function TeacherClasses() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState title={t('classes.title')} />
    </Screen>
  );
}
