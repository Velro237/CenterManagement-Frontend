import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import type { Job } from '@/lib/offlineQueue';

/** Small pill shown while writes wait for the connection; tap to retry now. */
export function OfflineBanner({ jobs, onRetry }: { jobs: Job[]; onRetry: () => void }) {
  const { t } = useTranslation();
  if (!jobs.length) return null;
  return (
    <View style={styles.pill} testID="offline-banner" pointerEvents="box-none">
      <Text style={styles.text}>{t('offline.pending', { count: jobs.length })}</Text>
      <Button compact textColor="#fff" onPress={onRetry} testID="offline-retry">
        {t('offline.retry')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', bottom: 80, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: '#424242', borderRadius: 20, paddingLeft: 14, elevation: 4 },
  text: { color: '#fff' },
});
