import React from 'react';
import { useTranslation } from 'react-i18next';
import { List, RadioButton } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';

export function RoleSwitcher() {
  const { t } = useTranslation();
  const { memberships, active, setActive } = useAuth();
  if (memberships.length <= 1) return null;
  return (
    <List.Section title={t('more.switch_role')} testID="role-switcher">
      <RadioButton.Group value={active?.id ?? ''} onValueChange={(id) => void setActive(id)}>
        {memberships.map((m) => (
          <RadioButton.Item
            key={m.id}
            value={m.id}
            testID={m.via_org ? `branch-option-${m.centre_id}` : `role-option-${m.role}`}
            label={`${m.via_org ? t('org.head_short') : t(`roles.${m.role}`)}${m.centre_name ? ` · ${m.centre_name}` : ''}`}
          />
        ))}
      </RadioButton.Group>
    </List.Section>
  );
}
