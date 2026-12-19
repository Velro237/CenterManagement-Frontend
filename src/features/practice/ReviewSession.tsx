import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

import * as practice from '@/api/practice';
import type { ReviewItem } from '@/api/practice';
import { EmptyState } from '@/components/ui';
import { errorText } from '@/lib/errors';

/** SM-2 grades: Again=1 (reset), Hard=3, Good=4, Easy=5. */
export const GRADES = [
  { key: 'again', q: 1, color: '#C62828' },
  { key: 'hard', q: 3, color: '#F9A825' },
  { key: 'good', q: 4, color: '#1565C0' },
  { key: 'easy', q: 5, color: '#0F9D58' },
] as const;

export function ReviewSession({ items, answer = practice.answerReview, onDone }: { items: ReviewItem[]; answer?: typeof practice.answerReview; onDone?: (n: number) => void }) {
  const { t } = useTranslation();
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cur = items[i];

  if (!items.length) return <EmptyState icon="check-all" title={t('review.nothing_due')} hint={t('review.nothing_due_hint')} />;
  if (!cur) return <EmptyState icon="party-popper" title={t('review.done', { count: items.length })} />;

  const grade = async (q: number) => {
    setBusy(true);
    setError(null);
    try {
      await answer(cur.source, cur.id, q);
      setShown(false);
      if (i + 1 >= items.length) onDone?.(items.length);
      setI(i + 1);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Text variant="labelMedium" testID="review-progress">
        {t('review.progress', { i: i + 1, n: items.length })}
      </Text>
      <Card mode="outlined" testID="review-card">
        <Card.Content style={{ gap: 8, minHeight: 140, justifyContent: 'center' }}>
          {cur.source === 'mistake' ? (
            <>
              <Text variant="labelMedium">{t('review.fix_this')}</Text>
              <Text variant="titleLarge" style={{ textDecorationLine: shown ? 'line-through' : 'none' }} testID="review-front">
                {cur.wrong}
              </Text>
            </>
          ) : (
            <Text variant="titleLarge" testID="review-front">
              {cur.front}
            </Text>
          )}
          {shown ? (
            <>
              <Text variant="titleLarge" style={{ color: '#0F9D58' }} testID="review-back">
                {cur.back}
              </Text>
              {cur.hint ? <Text variant="bodySmall">{cur.hint}</Text> : null}
            </>
          ) : null}
        </Card.Content>
      </Card>
      {shown ? (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {GRADES.map((g) => (
            <Button key={g.key} mode="contained" buttonColor={g.color} compact style={{ flex: 1 }} onPress={() => grade(g.q)} disabled={busy} testID={`review-${g.key}`}>
              {t(`review.${g.key}`)}
            </Button>
          ))}
        </View>
      ) : (
        <Button mode="contained" icon="eye" onPress={() => setShown(true)} testID="review-show">
          {t('review.show')}
        </Button>
      )}
      {error ? <Text style={{ color: '#C62828' }}>{error}</Text> : null}
    </>
  );
}
