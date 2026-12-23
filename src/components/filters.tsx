import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Badge, Button, Chip, Searchbar, Text } from 'react-native-paper';

import { PERIODS, type Period } from '@/lib/filters';
import { palette, radius, spacing } from '@/theme';

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: string;
}

/**
 * One filter: a label and a row of chips ("All" + options). Tapping the selected chip again clears it.
 * Hidden when there is nothing to choose (fewer than two options).
 */
export function ChipFilter<T extends string>({
  label,
  options,
  value,
  onChange,
  testID,
  showAll = true,
}: {
  label: string;
  options: FilterOption<T>[];
  value: T | null;
  onChange: (v: T | null) => void;
  testID: string;
  showAll?: boolean;
}) {
  const { t } = useTranslation();
  if (options.length < 2 && value === null) return null;
  return (
    <View style={styles.group} testID={testID}>
      <Text variant="labelMedium" style={styles.groupLabel}>
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {showAll ? (
          <Chip compact selected={value === null} showSelectedCheck={false} mode={value === null ? 'flat' : 'outlined'} onPress={() => onChange(null)} testID={`${testID}-all`}>
            {t('common.all')}
          </Chip>
        ) : null}
        {options.map((o) => (
          <Chip
            key={o.value}
            compact
            icon={o.icon}
            selected={value === o.value}
            showSelectedCheck={false}
            mode={value === o.value ? 'flat' : 'outlined'}
            onPress={() => onChange(value === o.value ? null : o.value)}
            testID={`${testID}-${o.value}`}
          >
            {o.count != null ? `${o.label} (${o.count})` : o.label}
          </Chip>
        ))}
      </ScrollView>
    </View>
  );
}

/** Tabs of one screen as chips (always one selected). */
export function TabChips<T extends string>({ tabs, value, onChange, testID }: { tabs: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; testID: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.tabs}>
      {tabs.map((x) => (
        <Chip key={x.value} selected={value === x.value} showSelectedCheck={false} mode={value === x.value ? 'flat' : 'outlined'} onPress={() => onChange(x.value)} testID={`${testID}-${x.value}`}>
          {x.count ? `${x.label} (${x.count})` : x.label}
        </Chip>
      ))}
    </ScrollView>
  );
}

/** Period chips (today, 7 days, 30 days, this month, last month, this year). */
export function PeriodFilter({ value, onChange, testID, label }: { value: Period; onChange: (p: Period) => void; testID: string; label?: string }) {
  const { t } = useTranslation();
  return (
    <ChipFilter
      label={label ?? t('filters.period')}
      testID={testID}
      value={value === 'all' ? null : value}
      onChange={(v) => onChange(v ?? 'all')}
      options={PERIODS.filter((p) => p !== 'all').map((p) => ({ value: p, label: t(`filters.periods.${p}`) }))}
    />
  );
}

/**
 * Search field plus a button that reveals filter controls on demand.
 * `active` is the number of filters set (shown as a badge); `onReset` clears them all.
 */
export function FilterBar({
  search,
  onSearch,
  onSubmit,
  placeholder,
  active,
  onReset,
  children,
  testID,
  searchTestID,
  resultText,
}: {
  search?: string;
  onSearch?: (v: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  active: number;
  onReset: () => void;
  children?: React.ReactNode;
  testID: string;
  searchTestID?: string;
  resultText?: string;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.bar} testID={testID}>
      <View style={styles.top}>
        {onSearch ? (
          <Searchbar
            style={styles.search}
            inputStyle={styles.searchInput}
            placeholder={placeholder ?? t('common.search')}
            value={search ?? ''}
            onChangeText={onSearch}
            onSubmitEditing={onSubmit}
            onIconPress={onSubmit}
            onClearIconPress={() => {
              onSearch('');
            }}
            testID={searchTestID ?? `${testID}-search`}
          />
        ) : (
          <View style={styles.search} />
        )}
        {children ? (
          <View>
            <Button mode={open ? 'contained-tonal' : 'outlined'} icon="filter-variant" onPress={() => setOpen((o) => !o)}
              accessibilityState={{ expanded: open }} testID={`${testID}-toggle`} compact>
              {t('filters.title')}
            </Button>
            {active > 0 ? (
              <Badge style={styles.badge} size={18} testID={`${testID}-active`}>
                {active}
              </Badge>
            ) : null}
          </View>
        ) : null}
      </View>
      {children && open ? <View style={styles.panel}>{children}</View> : null}
      {resultText || active > 0 ? (
        <View style={styles.result}>
          {resultText ? (
            <Text variant="bodySmall" style={styles.muted} testID={`${testID}-count`}>
              {resultText}
            </Text>
          ) : (
            <View />
          )}
          {active > 0 ? (
            <Button compact icon="filter-remove-outline" onPress={onReset} testID={`${testID}-reset`}>
              {t('filters.reset')}
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Number of filters that are set (null / '' / 'all' count as unset). */
export function countActive(...values: unknown[]): number {
  return values.filter((v) => v !== null && v !== undefined && v !== '' && v !== 'all' && v !== false).length;
}

const styles = StyleSheet.create({
  tabs: { flexGrow: 0 },
  bar: { gap: spacing.sm },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  search: { flex: 1, minWidth: 0 },
  searchInput: { minHeight: 0 },
  badge: { position: 'absolute', top: -6, right: -6 },
  panel: { gap: spacing.sm, padding: spacing.md, backgroundColor: '#FFFFFF', borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  group: { gap: 4 },
  groupLabel: { color: palette.muted },
  chips: { gap: 6, paddingRight: spacing.md },
  result: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 },
  muted: { color: palette.muted, marginLeft: 4 },
});
