import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Icon, Text } from 'react-native-paper';

import { type CentreLimitKey, centreUsage } from '@/api/admin';
import { useActive } from '@/auth/AuthProvider';
import { useAsync } from '@/lib/useAsync';
import { palette } from '@/theme';

export type LimitLevel = 'ok' | 'near' | 'full';

/** near = the last tenth (at least the last place) of the limit is left. */
export function limitLevel(used: number, limit: number | null | undefined): LimitLevel | null {
  if (limit == null) return null;
  if (used >= limit) return 'full';
  return used >= limit * 0.9 || limit - used === 1 ? 'near' : 'ok';
}

const LOOK: Record<LimitLevel, { fg: string; bg: string; icon: string }> = {
  ok: { fg: palette.muted, bg: palette.canvas, icon: 'information-outline' },
  near: { fg: palette.warning, bg: palette.warningSoft, icon: 'alert-outline' },
  full: { fg: palette.danger, bg: palette.dangerSoft, icon: 'close-octagon-outline' },
};

/** Says before a form is filled in how many places the plan leaves. Unlimited: nothing is shown. The server enforces the limit. */
export function LimitNotice({ limits }: { limits: CentreLimitKey[] }) {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const usage = useAsync(() => centreUsage(centreId!), [centreId], !!centreId);
  return (
    <>
      {limits.map((k) => {
        const u = usage.data?.[k];
        const level = u ? limitLevel(u.used, u.limit) : null;
        if (!u || !level) return null;
        const look = LOOK[level];
        return (
          <View key={k} style={[styles.box, { backgroundColor: look.bg }]} testID={`limit-notice-${k}-${level}`}>
            <Icon source={look.icon} size={18} color={look.fg} />
            <Text variant="bodySmall" style={[styles.flex, { color: look.fg }]}>
              {`${t(`plan.usage.${k}`)}: ${t('plan.used_of', { used: u.used, limit: u.limit })}${level === 'ok' ? '' : ` ${t(`plan.limit_${level}`, { count: u.limit! - u.used })}`}`}
            </Text>
            {level !== 'ok' && role === 'owner' ? <Button compact onPress={() => router.push('/plan')}>{t('plan.title')}</Button> : null}
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  flex: { flex: 1 },
});
