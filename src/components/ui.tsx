import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { ActivityIndicator, Button, Card, Chip, Text, useTheme } from 'react-native-paper';

import { planErrorText } from '@/lib/planError';
import { MAX_CONTENT_WIDTH, spacing } from '@/theme';

export function Screen({
  children,
  refreshing,
  onRefresh,
  scroll = true,
  style,
  testID,
}: {
  children?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
  style?: ViewStyle;
  testID?: string;
}) {
  const theme = useTheme();
  const inner = <View style={[styles.inner, style]}>{children}</View>;
  if (!scroll) return <View testID={testID} style={[styles.root, { backgroundColor: theme.colors.background }]}>{inner}</View>;
  return (
    <ScrollView
      testID={testID}
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.scroll}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
      keyboardShouldPersistTaps="handled"
    >
      {inner}
    </ScrollView>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text variant="titleMedium" style={styles.sectionTitle}>
        {children}
      </Text>
      {right}
    </View>
  );
}

export function StatCard({ label, value, icon, tone, testID }: { label: string; value: string | number; icon?: string; tone?: 'good' | 'bad' | 'warn'; testID?: string }) {
  const theme = useTheme();
  const color = tone === 'bad' ? theme.colors.error : tone === 'warn' ? '#B45309' : tone === 'good' ? '#0F9D58' : theme.colors.primary;
  return (
    <Card style={styles.stat} mode="contained" testID={testID}>
      <Card.Content>
        {icon ? <MaterialCommunityIcons name={icon as never} size={22} color={color} /> : null}
        <Text variant="headlineSmall" style={{ color, fontWeight: '700' }}>
          {value}
        </Text>
        <Text variant="bodySmall" numberOfLines={2}>
          {label}
        </Text>
      </Card.Content>
    </Card>
  );
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

export function EmptyState({ title, hint, action, icon = 'information-outline' }: { title: string; hint?: string; action?: React.ReactNode; icon?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.empty} testID="empty-state">
      <MaterialCommunityIcons name={icon as never} size={40} color={theme.colors.outline} />
      <Text variant="titleMedium" style={styles.center}>
        {title}
      </Text>
      {hint ? (
        <Text variant="bodyMedium" style={[styles.center, { color: theme.colors.onSurfaceVariant }]}>
          {hint}
        </Text>
      ) : null}
      {action}
    </View>
  );
}

export function Loading() {
  const { t } = useTranslation();
  return (
    <View style={styles.empty} accessibilityLabel={t('common.loading')}>
      <ActivityIndicator />
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.empty} testID="error-view">
      <Text variant="titleMedium">{t('common.error')}</Text>
      <Text variant="bodySmall" style={styles.center}>
        {planErrorText(t, error.message) ?? error.message}
      </Text>
      {onRetry ? (
        <Button mode="outlined" onPress={onRetry}>
          {t('common.retry')}
        </Button>
      ) : null}
    </View>
  );
}

/** Render loading / error / content for a useAsync state. */
export function AsyncView<T>({ state, children }: { state: { data: T | undefined; error?: Error; loading: boolean; reload: () => void }; children: (d: T) => React.ReactNode }) {
  if (state.error) return <ErrorView error={state.error} onRetry={state.reload} />;
  if (state.data === undefined) return <Loading />;
  return <>{children(state.data)}</>;
}

export function StatusChip({ label, color }: { label: string; color: string }) {
  return (
    <Chip compact style={{ backgroundColor: `${color}22` }} textStyle={{ color, fontSize: 12 }}>
      {label}
    </Chip>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1 },
  inner: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', padding: spacing.lg, gap: spacing.md },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  sectionTitle: { fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stat: { flexGrow: 1, flexBasis: 150, minWidth: 140 },
  empty: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
});
