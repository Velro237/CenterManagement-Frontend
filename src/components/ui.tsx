import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { ActivityIndicator, Button, Text, useTheme } from 'react-native-paper';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { avatarUrl } from '@/lib/avatar';
import { errorText } from '@/lib/errors';
import { MAX_CONTENT_WIDTH, accentCycle, brandGradient, palette, radius, shadow, spacing } from '@/theme';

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
  const theme = useTheme();
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionLeft}>
        <View style={[styles.sectionAccent, { backgroundColor: theme.colors.primary }]} />
        <Text variant="titleMedium" style={styles.sectionTitle}>
          {children}
        </Text>
      </View>
      {right}
    </View>
  );
}

/** Long amounts ("2 580 000 FCFA") shrink instead of being cut off on a phone. */
const valueSize = (v: string) => (v.length <= 7 ? 26 : v.length <= 11 ? 21 : 17);

const TONES = {
  good: { fg: palette.success, bg: palette.successSoft },
  bad: { fg: palette.danger, bg: palette.dangerSoft },
  warn: { fg: palette.warning, bg: palette.warningSoft },
  none: { fg: palette.brand, bg: palette.brandSoft },
};

export function StatCard({ label, value, icon, tone, testID, hint }: { label: string; value: string | number; icon?: string; tone?: 'good' | 'bad' | 'warn'; testID?: string; /** second line: comparison or share */ hint?: string }) {
  const c = TONES[tone ?? 'none'];
  return (
    <View style={[styles.stat, shadow]} testID={testID}>
      <View style={styles.statTop}>
        {icon ? (
          <View style={[styles.statIcon, { backgroundColor: c.bg }]}>
            <MaterialCommunityIcons name={icon as never} size={20} color={c.fg} />
          </View>
        ) : null}
      </View>
      <Text
        variant="headlineSmall"
        style={[styles.statValue, { color: tone ? c.fg : palette.ink, fontSize: valueSize(String(value)), lineHeight: valueSize(String(value)) + 8 }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text variant="bodySmall" numberOfLines={2} style={styles.statLabel}>
        {label}
      </Text>
      {hint ? (
        <Text variant="bodySmall" numberOfLines={2} style={{ color: palette.muted }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

export function EmptyState({ title, hint, action, icon = 'information-outline' }: { title: string; hint?: string; action?: React.ReactNode; icon?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.empty} testID="empty-state">
      <View style={styles.emptyIcon}>
        <MaterialCommunityIcons name={icon as never} size={34} color={palette.brand} />
      </View>
      <Text variant="titleMedium" style={styles.center}>
        {title}
      </Text>
      {hint ? (
        <Text variant="bodyMedium" style={[styles.center, styles.emptyHint, { color: theme.colors.onSurfaceVariant }]}>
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
      <View style={[styles.emptyIcon, { backgroundColor: palette.dangerSoft }]}>
        <MaterialCommunityIcons name="alert-circle-outline" size={34} color={palette.danger} />
      </View>
      <Text variant="titleMedium">{t('common.error')}</Text>
      <Text variant="bodySmall" style={styles.center}>
        {errorText(t, error)}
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
    <View style={[styles.chip, { backgroundColor: `${color}1A` }]}>
      <View style={[styles.chipDot, { backgroundColor: color }]} />
      <Text style={[styles.chipText, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

/** Brand gradient painted behind its children (SVG: no extra native module). */
export function GradientBox({ children, style, colors = brandGradient, testID }: { children?: React.ReactNode; style?: ViewStyle; colors?: readonly [string, string]; testID?: string }) {
  const id = React.useId().replace(/:/g, '');
  return (
    <View style={[styles.gradientBox, style]} testID={testID}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors[0]} />
            <Stop offset="1" stopColor={colors[1]} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#g${id})`} />
        <Circle cx="92" cy="8" r="34" fill="#FFFFFF" opacity={0.08} />
        <Circle cx="78" cy="105" r="22" fill="#FFFFFF" opacity={0.06} />
      </Svg>
      </View>
      {children}
    </View>
  );
}

/** Initials in a circle: profile avatar without images. */
export function Initials({ name, size = 44, light = false }: { name?: string | null; size?: number; light?: boolean }) {
  const letters =
    (name ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || '?';
  return (
    <View
      style={[
        styles.initials,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: light ? 'rgba(255,255,255,0.22)' : palette.brandSoft },
      ]}
    >
      <Text style={{ color: light ? '#FFFFFF' : palette.brand, fontWeight: '700', fontSize: size * 0.38 }}>{letters}</Text>
    </View>
  );
}

/** Profile picture in a circle; initials while there is none. */
export function Avatar({ name, path, size = 44, light = false, testID }: { name?: string | null; path?: string | null; size?: number; light?: boolean; testID?: string }) {
  const uri = avatarUrl(path);
  if (!uri) return <Initials name={name} size={size} light={light} />;
  return (
    <Image
      testID={testID}
      source={{ uri }}
      accessibilityLabel={name ?? undefined}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: palette.brandSoft }}
    />
  );
}

/** Greeting banner at the top of a home screen. */
export function Hero({
  title,
  subtitle,
  name,
  avatarPath,
  icon,
  children,
  testID,
  titleTestID,
  subtitleTestID,
}: {
  title: string;
  subtitle?: string;
  titleTestID?: string;
  subtitleTestID?: string;
  /** shows the picture (or initials) on the right */
  name?: string | null;
  avatarPath?: string | null;
  /** or an icon instead of initials */
  icon?: string;
  children?: React.ReactNode;
  testID?: string;
}) {
  return (
    <GradientBox style={styles.hero} testID={testID}>
      <View style={styles.heroRow}>
        <View style={styles.flex}>
          <Text variant="headlineSmall" style={styles.heroTitle} numberOfLines={2} testID={titleTestID}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="bodyMedium" style={styles.heroSubtitle} numberOfLines={2} testID={subtitleTestID}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {icon ? (
          <View style={styles.heroIcon}>
            <MaterialCommunityIcons name={icon as never} size={26} color="#FFFFFF" />
          </View>
        ) : name !== undefined ? (
          <Avatar name={name} path={avatarPath} size={52} light />
        ) : null}
      </View>
      {children}
    </GradientBox>
  );
}

/** Coloured rounded-square icon, the left element of menu rows and tiles. */
export function IconBadge({ icon, index = 0, color, size = 20 }: { icon: string; index?: number; color?: string; size?: number }) {
  const c = color ? { fg: color, bg: `${color}1A` } : accentCycle[index % accentCycle.length];
  return (
    <View style={[styles.iconBadge, { backgroundColor: c.bg, width: size + 18, height: size + 18 }]}>
      <MaterialCommunityIcons name={icon as never} size={size} color={c.fg} />
    </View>
  );
}

/** Big tappable shortcut for quick actions on dashboards. */
export function ActionTile({ icon, label, onPress, index = 0, testID, primary = false }: { icon: string; label: string; onPress: () => void; index?: number; testID?: string; primary?: boolean }) {
  const content = (
    <>
      {primary ? (
        <View style={[styles.iconBadge, styles.tileIconPrimary]}>
          <MaterialCommunityIcons name={icon as never} size={22} color="#FFFFFF" />
        </View>
      ) : (
        <IconBadge icon={icon} index={index} size={22} />
      )}
      <Text variant="labelLarge" style={[styles.tileLabel, primary && styles.tileLabelPrimary]} numberOfLines={2}>
        {label}
      </Text>
      <MaterialCommunityIcons name="chevron-right" size={20} color={primary ? 'rgba(255,255,255,0.8)' : palette.muted} />
    </>
  );
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.tileWrap, { opacity: pressed ? 0.85 : 1 }]}>
      {primary ? <GradientBox style={styles.tile}>{content}</GradientBox> : <View style={[styles.tile, styles.tileLight, shadow]}>{content}</View>}
    </Pressable>
  );
}

export function TileGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

/** White rounded group for list rows (settings-style); renders nothing when every row is hidden. */
export function ListCard({ children, title, style, testID }: { children: React.ReactNode; title?: string; style?: ViewStyle; testID?: string }) {
  // a group whose rows are all switched off leaves no empty box behind
  if (React.Children.toArray(children).length === 0) return null;
  return (
    <View style={style} testID={testID}>
      {title ? (
        <Text variant="labelMedium" style={styles.listCardTitle}>
          {title.toUpperCase()}
        </Text>
      ) : null}
      <View style={[styles.listCard, shadow]}>{children}</View>
    </View>
  );
}

/** White content card with an optional icon + title row. */
export function Panel({ title, icon, right, children, style, testID }: { title?: string; icon?: string; right?: React.ReactNode; children: React.ReactNode; style?: ViewStyle; testID?: string }) {
  return (
    <View style={[styles.panel, shadow, style]} testID={testID}>
      {title ? (
        <View style={styles.panelHead}>
          {icon ? <IconBadge icon={icon} size={18} /> : null}
          <Text variant="titleMedium" style={styles.panelTitle} numberOfLines={2}>
            {title}
          </Text>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: spacing.xl },
  inner: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', padding: spacing.lg, gap: spacing.md },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, gap: spacing.sm },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  sectionAccent: { width: 4, height: 18, borderRadius: 2 },
  sectionTitle: { fontWeight: '700', flexShrink: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  stat: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 150,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  statTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  statIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontWeight: '800' },
  statLabel: { color: palette.muted },
  empty: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: palette.brandSoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  emptyHint: { maxWidth: 420 },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  chipText: { fontSize: 12, fontWeight: '600' },
  gradientBox: { overflow: 'hidden', borderRadius: radius.lg },
  hero: { padding: spacing.xl, gap: spacing.md },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  heroTitle: { color: '#FFFFFF', fontWeight: '800' },
  heroSubtitle: { color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  heroIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  initials: { alignItems: 'center', justifyContent: 'center' },
  iconBadge: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileWrap: { flexGrow: 1, flexBasis: 220, minWidth: 200 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, paddingHorizontal: spacing.lg, borderRadius: radius.lg, minHeight: 68 },
  tileLight: { backgroundColor: '#FFFFFF', borderWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  tileIconPrimary: { width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.2)' },
  tileLabel: { flex: 1, color: palette.ink },
  tileLabelPrimary: { color: '#FFFFFF' },
  listCard: { backgroundColor: '#FFFFFF', borderRadius: radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: palette.line, paddingVertical: 4 },
  panel: { backgroundColor: '#FFFFFF', borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  panelTitle: { flex: 1, fontWeight: '700' },
  listCardTitle: { color: palette.muted, marginLeft: spacing.sm, marginBottom: 6, letterSpacing: 0.8 },
});
