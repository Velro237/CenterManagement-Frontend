import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar, Button, Card } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';

/** Owner home: link to the organisation overview for organisation heads. */
export function OrgBanner() {
  const { t } = useTranslation();
  const { organisations, active } = useAuth();
  const orgs = organisations ?? [];
  if (orgs.length === 0) return null;
  return (
    <>
      {orgs.map((o) => (
        <Card key={o.id} mode="outlined" testID={`org-banner-${o.id}`}>
          <Card.Title
            title={o.name}
            subtitle={`${t('org.branches', { count: o.centres.length })}${active?.centre_name ? ` · ${t('org.current_branch', { name: active.centre_name })}` : ''}`}
            left={(p) => <Avatar.Icon {...p} icon="domain" />}
          />
          <Card.Actions>
            <Button mode="contained-tonal" icon="office-building-cog" onPress={() => router.push(`/org/${o.id}`)} testID={`org-open-${o.id}`}>
              {t('org.overview')}
            </Button>
          </Card.Actions>
        </Card>
      ))}
    </>
  );
}
