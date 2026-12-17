import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, Text } from 'react-native-paper';

import { myChildren } from '@/api/parents';
import { useAuth } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen, SectionTitle } from '@/components/ui';
import { useAsync } from '@/lib/useAsync';

/** Parent home: one card per linked child (across centres). */
export function ParentHome() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const state = useAsync(() => myChildren(), [profile?.id], !!profile);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="parent-home">
      <Text variant="headlineSmall">{t('parents.hello', { name: profile?.full_name?.split(' ')[0] ?? '' })}</Text>
      <SectionTitle
        right={
          <Button compact icon="bell-outline" testID="parent-notifications" onPress={() => router.push('/notifications')}>
            {t('notif.title')}
          </Button>
        }
      >
        {t('parents.my_children')}
      </SectionTitle>
      <AsyncView state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={t('parents.no_children')} hint={t('parents.no_children_hint')} icon="account-child-outline" />
          ) : (
            <>
              {rows.map((c) => (
                <Card
                  key={c.link_id}
                  mode="outlined"
                  testID={`child-card-${c.student_id}`}
                  onPress={() => router.push(`/child/${c.centre_id}/${c.student_id}`)}
                  style={{ marginBottom: 8 }}
                >
                  <Card.Title
                    title={c.full_name}
                    subtitle={[c.centre_name, ...c.classes].join(' · ')}
                    right={() =>
                      c.open_alerts > 0 ? (
                        <Badge testID={`child-alerts-${c.student_id}`} style={{ marginRight: 16 }}>
                          {c.open_alerts}
                        </Badge>
                      ) : null
                    }
                  />
                </Card>
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
