import { MD3LightTheme, type MD3Theme } from 'react-native-paper';
import { Platform } from 'react-native';

/** Brand palette: one place for every colour the app paints by hand. */
export const palette = {
  brand: '#4F46E5',
  brandDark: '#3730A3',
  brandAccent: '#7C3AED',
  brandSoft: '#EEF0FF',
  ink: '#0F172A',
  muted: '#64748B',
  line: '#E6E8F0',
  canvas: '#F4F6FB',
  success: '#059669',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#0284C7',
  infoSoft: '#E0F2FE',
};

/** Gradient used by heroes and the login brand panel. */
export const brandGradient = [palette.brand, palette.brandAccent] as const;

/** Tinted icon colours, cycled for menus and tiles so lists read at a glance. */
export const accentCycle = [
  { fg: '#4F46E5', bg: '#EEF0FF' },
  { fg: '#0891B2', bg: '#E0F7FA' },
  { fg: '#059669', bg: '#DCFCE7' },
  { fg: '#D97706', bg: '#FEF3C7' },
  { fg: '#DB2777', bg: '#FCE7F3' },
  { fg: '#7C3AED', bg: '#F3E8FF' },
];

const webFont = Platform.OS === 'web' ? { fontFamily: 'Inter, "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif' } : {};

/** Tighter, heavier headings; on web a modern sans stack (native keeps the system font). */
function buildFonts(): MD3Theme['fonts'] {
  const base = MD3LightTheme.fonts;
  const weights: Partial<Record<keyof typeof base, { fontWeight: '600' | '700' | '800'; letterSpacing?: number }>> = {
    displaySmall: { fontWeight: '800', letterSpacing: -0.5 },
    headlineLarge: { fontWeight: '800', letterSpacing: -0.5 },
    headlineMedium: { fontWeight: '800', letterSpacing: -0.4 },
    headlineSmall: { fontWeight: '700', letterSpacing: -0.3 },
    titleLarge: { fontWeight: '700', letterSpacing: -0.2 },
    titleMedium: { fontWeight: '600' },
    labelLarge: { fontWeight: '600' },
  };
  const out = { ...base } as Record<string, object>;
  for (const key of Object.keys(base) as (keyof typeof base)[]) {
    out[key] = { ...base[key], ...webFont, ...(weights[key] ?? {}) };
  }
  return out as MD3Theme['fonts'];
}

export const theme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 4,
  fonts: buildFonts(),
  colors: {
    ...MD3LightTheme.colors,
    primary: palette.brand,
    onPrimary: '#FFFFFF',
    primaryContainer: '#E0E3FF',
    onPrimaryContainer: '#1E1B6B',
    secondary: '#0F766E',
    onSecondary: '#FFFFFF',
    // SegmentedButtons and selected chips paint with this: keep it on-brand
    secondaryContainer: '#E0E3FF',
    onSecondaryContainer: '#1E1B6B',
    tertiary: palette.warning,
    tertiaryContainer: palette.warningSoft,
    onTertiaryContainer: '#5A3300',
    error: palette.danger,
    errorContainer: palette.dangerSoft,
    background: palette.canvas,
    surface: '#FFFFFF',
    onSurface: palette.ink,
    onBackground: palette.ink,
    surfaceVariant: '#F1F3F9',
    onSurfaceVariant: palette.muted,
    outline: '#CBD2E0',
    outlineVariant: palette.line,
    elevation: {
      level0: 'transparent',
      level1: '#FFFFFF',
      level2: '#FFFFFF',
      level3: '#FFFFFF',
      level4: '#FFFFFF',
      level5: '#FFFFFF',
    },
  },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
export const MAX_CONTENT_WIDTH = 1100;

/** Soft card shadow, light enough for low-end Android (elevation 1). */
export const shadow = Platform.select({
  web: { boxShadow: '0 1px 2px rgba(15,23,42,0.04), 0 4px 16px rgba(15,23,42,0.06)' },
  default: { elevation: 1, shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
}) as object;

export const statusColors: Record<string, string> = {
  present: palette.success,
  late: palette.warning,
  absent: palette.danger,
  excused: '#6B7280',
  paid: palette.success,
  partial: palette.warning,
  unpaid: palette.danger,
  overdue: palette.danger,
};
