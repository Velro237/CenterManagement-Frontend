import { router, Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { List, Text } from 'react-native-paper';

import { Screen } from '@/components/ui';
import { GAMES } from '@/features/practice/GameRunner';

export default function GamesHub() {
  const { t } = useTranslation();
  const { level = 'A1' } = useLocalSearchParams<{ level?: string }>();
  return (
    <Screen testID="games-screen">
      <Stack.Screen options={{ headerShown: true, title: t('games.title') }} />
      <Text variant="bodySmall">{t('games.hint', { level })}</Text>
      {GAMES.map((g) => (
        <List.Item
          key={g.key}
          testID={`game-${g.key}`}
          title={t(`games.${g.key}.title`)}
          description={t(`games.${g.key}.desc`)}
          left={(p) => <List.Icon {...p} icon={g.icon} />}
          onPress={() => router.push({ pathname: '/games/[game]', params: { game: g.key, level } })}
        />
      ))}
    </Screen>
  );
}
