import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Badge, Button, List } from 'react-native-paper';

import { myChildren } from '@/api/parents';
import { useAuth } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Hero, Initials, ListCard, Screen, SectionTitle } from '@/components/ui';
import { useAsync } from '@/lib/useAsync';

/** Parent home: one card per linked child (across centres). */
export function ParentHome() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const state = useAsync(() => myChildren(), [profile?.id], !!profile);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="parent-home">
      <Hero title={t('parents.hello', { name: profile?.full_name?.split(' ')[0] ?? '' })} subtitle={t('roles.parent')} name={profile?.full_name} />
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
            <ListCard>
              {rows.map((c) => (
                <List.Item
                  key={c.link_id}
                  testID={`child-card-${c.student_id}`}
                  onPress={() => router.push(`/child/${c.centre_id}/${c.student_id}`)}
                  title={c.full_name}
                  titleStyle={styles.name}
                  description={[c.centre_name, ...c.classes].join(' · ')}
                  descriptionNumberOfLines={2}
                  style={styles.item}
                  left={() => <Initials name={c.full_name} size={44} />}
                  right={(p) => (
                    <View style={styles.right}>
                      {c.open_alerts > 0 ? <Badge testID={`child-alerts-${c.student_id}`}>{c.open_alerts}</Badge> : null}
                      <List.Icon {...p} icon="chevron-right" />
                    </View>
                  )}
                />
              ))}
            </ListCard>
          )
        }
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { paddingLeft: 12, paddingVertical: 10 },
  name: { fontWeight: '600' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
