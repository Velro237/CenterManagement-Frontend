import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Text } from 'react-native-paper';

import { listMistakes, resolveMistake } from '@/api/learning';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen, StatusChip } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { speak } from '@/lib/speech';
import { useAsync } from '@/lib/useAsync';

export default function MistakesScreen() {
  const { t } = useTranslation();
  const { profileId } = useActive();
  const state = useAsync(() => listMistakes(profileId!), [profileId], !!profileId);
  return (
    <Screen testID="mistakes-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('mistakes.title') }} />
      <Text variant="bodySmall">{t('mistakes.hint')}</Text>
      <AsyncView state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon="emoticon-happy-outline" title={t('mistakes.none')} />
          ) : (
            <>
              {rows.map((m) => (
                <Card key={m.id} mode="outlined" testID="mistake-card">
                  <Card.Title
                    title={m.correction}
                    titleNumberOfLines={3}
                    subtitle={`${t(`mistakes.source.${m.source}`)} · ${formatDate(m.created_at)}`}
                    right={() => <StatusChip label={m.level ?? ''} color="#1565C0" />}
                  />
                  <Card.Content>
                    <Text style={{ textDecorationLine: 'line-through', color: '#C62828' }}>{m.original}</Text>
                    {m.explanation ? <Text variant="bodySmall">{m.explanation}</Text> : null}
                  </Card.Content>
                  <Card.Actions>
                    <Button icon="volume-high" onPress={() => speak(m.correction, m.language ?? 'de')}>
                      {t('learn.listen')}
                    </Button>
                    <Button
                      icon="check"
                      testID={`mistake-resolve-${m.id}`}
                      onPress={async () => {
                        await resolveMistake(m.id);
                        await state.reload();
                      }}
                    >
                      {t('mistakes.resolve')}
                    </Button>
                  </Card.Actions>
                </Card>
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
