import React from 'react';
import { useTranslation } from 'react-i18next';

import { useActive } from '@/auth/AuthProvider';
import { EmptyState, Screen } from '@/components/ui';
import { PlatformConsole } from '@/features/platform/PlatformConsole';

export default function AdminTab() {
  const { t } = useTranslation();
  const { role } = useActive();
  if (role === 'super_admin') return <PlatformConsole />;
  return (
    <Screen>
      <EmptyState title={t('tabs.admin')} hint={t('empty.generic')} />
    </Screen>
  );
}
