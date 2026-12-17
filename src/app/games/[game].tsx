import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import type { GameKey } from '@/api/practice';
import { useActive } from '@/auth/AuthProvider';
import { EmptyState, Screen } from '@/components/ui';
import { GAMES, GameRunner } from '@/features/practice/GameRunner';

export default function GameScreen() {
  const { t } = useTranslation();
  const { game, level = 'A1' } = useLocalSearchParams<{ game: GameKey; level?: string }>();
  const { centreId } = useActive();
  const known = GAMES.some((g) => g.key === game);
  return (
    <Screen testID="game-screen">
      <Stack.Screen options={{ headerShown: true, title: known ? t(`games.${game}.title`) : t('games.title') }} />
      {known ? <GameRunner game={game} level={level} centreId={centreId} /> : <EmptyState title={t('games.unknown')} />}
    </Screen>
  );
}
