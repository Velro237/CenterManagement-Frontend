import { MD3LightTheme, type MD3Theme } from 'react-native-paper';

export const theme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 10,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#0B5FFF',
    onPrimary: '#FFFFFF',
    primaryContainer: '#DCE6FF',
    secondary: '#0F9D58',
    secondaryContainer: '#D7F5E5',
    tertiary: '#F59E0B',
    error: '#C62828',
    background: '#F6F7FB',
    surface: '#FFFFFF',
    surfaceVariant: '#EEF1F8',
  },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const MAX_CONTENT_WIDTH = 1100;
export const statusColors: Record<string, string> = {
  present: '#0F9D58',
  late: '#F59E0B',
  absent: '#C62828',
  excused: '#6B7280',
  paid: '#0F9D58',
  partial: '#F59E0B',
  unpaid: '#C62828',
  overdue: '#C62828',
};
