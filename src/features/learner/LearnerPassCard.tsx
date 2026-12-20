import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from 'react-native-paper';

import type { LearnerProfile } from '@/api/learner';
import { StatusChip } from '@/components/ui';
import { useSoloStrings } from '@/i18n/solo';
import { formatDate, formatXAF } from '@/lib/format';

/** Pass for the learner's own level (no class, no centre). */
export function LearnerPassCard({ learner }: { learner: LearnerProfile }) {
  const { t } = useTranslation();
  useSoloStrings();
  if (!learner.level_id || !learner.has_app_content) return null;
  const pass = learner.pass;
  return (
    <Card mode="contained" testID="learner-pass-card">
      <Card.Title
        title={t('pass.title', { level: learner.label })}
        subtitle={pass ? (pass.expires_at ? t('pass.active_until', { date: formatDate(pass.expires_at) }) : t('solo.pass_unlimited')) : t('pass.pitch')}
      />
      <Card.Actions>
        {pass ? (
          <StatusChip label={t('pass.active')} color="#0F9D58" />
        ) : (
          <Button mode="contained" icon="lock-open-variant" testID="pass-buy" onPress={() => router.push(`/pass/${learner.level_id}`)}>
            {t('pass.activate_for', { price: formatXAF(learner.price_app_pass ?? 0) })}
          </Button>
        )}
      </Card.Actions>
    </Card>
  );
}
