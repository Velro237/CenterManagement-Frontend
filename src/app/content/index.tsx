import { router, Stack, useFocusEffect } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, List, Text } from 'react-native-paper';

import { listCentreContent } from '@/api/learning';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { itemIcon } from '@/features/learn/icons';
import { useAsync, useReloadOnFocus } from '@/lib/useAsync';

/** Centre-private content layer (separate from the platform's global content). */
export default function CentreContentScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const state = useAsync(() => listCentreContent(centreId!), [centreId], !!centreId);
  useReloadOnFocus(state.reload, useFocusEffect);
  return (
    <Screen testID="centre-content" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('content.title_centre') }} />
      <Text variant="bodySmall">{t('content.layer_hint')}</Text>
      <Button mode="contained" icon="plus" onPress={() => router.push('/content/new')} testID="content-new" style={{ alignSelf: 'flex-start' }}>
        {t('content.new')}
      </Button>
      <AsyncView state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={t('content.none')} />
          ) : (
            <>
              {rows.map((i) => (
                <List.Item
                  key={i.id}
                  title={i.title}
                  description={[i.level, t(`content.kinds.${i.kind}`), i.book_ref].filter(Boolean).join(' · ')}
                  left={(p) => <List.Icon {...p} icon={itemIcon(i)} />}
                  onPress={() => router.push(`/learn/${i.id}`)}
                />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
