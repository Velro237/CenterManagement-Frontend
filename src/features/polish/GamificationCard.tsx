import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, Chip, Icon, Text } from 'react-native-paper';

import type { Gamification } from '@/api/polish';

export const BADGE_ICONS: Record<string, string> = {
  first_exercise: 'star-outline',
  streak_7: 'fire',
  reviews_100: 'cards',
  mock_passed: 'school',
  ddd_master: 'format-letter-case',
  points_1000: 'trophy',
};

/** Streak, points, daily challenge and badges on the student home. */
export function GamificationCard({ g, classId }: { g: Gamification; classId?: string | null }) {
  const { t } = useTranslation();
  const c = g.challenge;
  return (
    <Card mode="outlined" testID="gamification-card">
      <Card.Content style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          <View style={{ alignItems: 'center' }} testID="streak">
            <Icon source="fire" size={28} color={g.active_today ? '#F57C00' : '#BDBDBD'} />
            <Text variant="titleLarge">{g.streak}</Text>
            <Text variant="labelSmall">{t('gami.streak_days', { count: g.streak })}</Text>
          </View>
          <View style={{ alignItems: 'center' }} testID="points">
            <Icon source="star-four-points" size={28} color="#F9A825" />
            <Text variant="titleLarge">{g.points_total}</Text>
            <Text variant="labelSmall">{t('gami.points_week', { count: g.points_week })}</Text>
          </View>
        </View>
        {!g.active_today && g.streak > 0 ? <Text variant="bodySmall">{t('gami.keep_streak')}</Text> : null}
        <View testID="daily-challenge" style={{ gap: 4 }}>
          <Text variant="titleSmall">{c.completed ? `✅ ${t('gami.challenge_done')}` : t('gami.challenge')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Chip compact icon={c.exercise ? 'check' : 'checkbox-blank-outline'} onPress={() => router.push('/learn')}>
              {t('gami.ch_exercise')}
            </Chip>
            <Chip compact icon={c.game ? 'check' : 'checkbox-blank-outline'} onPress={() => router.push('/games')}>
              {t('gami.ch_game')}
            </Chip>
            <Chip compact icon={c.reviews >= c.reviews_target ? 'check' : 'checkbox-blank-outline'} onPress={() => router.push('/review')}>
              {t('gami.ch_reviews', { done: Math.min(c.reviews, c.reviews_target), target: c.reviews_target })}
            </Chip>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} testID="badges">
          {g.badges.map((b) => (
            <Chip key={b.key} compact icon={BADGE_ICONS[b.key] ?? 'medal'} disabled={!b.earned} testID={`badge-${b.key}${b.earned ? '-earned' : ''}`}>
              {t(`gami.badge.${b.key}`)}
            </Chip>
          ))}
        </View>
      </Card.Content>
      {classId ? (
        <Card.Actions>
          <Button icon="podium" onPress={() => router.push({ pathname: '/leaderboard', params: { classId } })} testID="open-leaderboard">
            {t('gami.leaderboard')}
          </Button>
        </Card.Actions>
      ) : null}
    </Card>
  );
}
