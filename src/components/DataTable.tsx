import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from 'react-native-paper';

import { palette, radius, shadow, spacing } from '@/theme';

export interface Column<T> {
  key: string;
  label: string;
  /** share of the width (default 1) */
  flex?: number;
  align?: 'left' | 'right';
  /** text, or a component such as a status chip */
  cell: (row: T) => React.ReactNode;
  /** on a phone: headline (left), amount (right of the headline), or a line below; false = not shown */
  phone?: 'title' | 'value' | 'line' | false;
}

/** From this width rows are a table with a header; below it each row is a compact card. */
export const TABLE_WIDTH = 760;

function Cell({ children, right, strong }: { children: React.ReactNode; right?: boolean; strong?: boolean }) {
  if (typeof children !== 'string' && typeof children !== 'number') return <View style={right ? styles.end : undefined}>{children}</View>;
  return (
    <Text variant="bodyMedium" numberOfLines={2} style={[right && styles.number, strong && styles.strong]}>
      {children}
    </Text>
  );
}

/** Rows with aligned columns on a wide screen, cards on a phone. The first `title` column names the row. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onPress,
  rowTestID,
  action,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onPress?: (row: T) => void;
  rowTestID?: string;
  /** button at the end of a row */
  action?: { label: string; flex?: number; render: (row: T) => React.ReactNode };
}) {
  const wide = useWindowDimensions().width >= TABLE_WIDTH;
  const total = columns.reduce((n, c) => n + (c.flex ?? 1), 0);
  const of = (where: Column<T>['phone']) => columns.filter((c) => (c.phone ?? 'line') === where);
  return (
    <View style={[styles.table, shadow]} role="table">
      {wide ? (
        <View style={[styles.line, styles.head]} role="row">
          <View style={[styles.row, styles.headRow, { flex: action ? total : 1 }]}>
          {columns.map((c) => (
            <Text key={c.key} role="columnheader" variant="labelMedium" numberOfLines={1} style={[{ flex: c.flex ?? 1 }, styles.headText, c.align === 'right' && styles.number]}>
              {c.label}
            </Text>
          ))}
          </View>
          {action ? <Text role="columnheader" variant="labelMedium" style={[{ flex: action.flex ?? 1 }, styles.headText, styles.number, styles.headAction]}>{action.label}</Text> : null}
        </View>
      ) : null}
      {rows.map((r, i) => (
        <View key={rowKey(r)} testID={rowTestID} role="row" style={[styles.line, i > 0 && styles.border]}>
          <Pressable
            style={(s) => [wide ? styles.row : styles.card, { flex: wide && action ? total : 1 }, (s as { hovered?: boolean }).hovered && !!onPress && styles.hover]}
            disabled={!onPress}
            onPress={() => onPress?.(r)}
          >
            {wide ? (
              columns.map((c) => (
                <View key={c.key} role="cell" style={{ flex: c.flex ?? 1 }}>
                  <Cell right={c.align === 'right'} strong={c.phone === 'title' || c.phone === 'value'}>{c.cell(r)}</Cell>
                </View>
              ))
            ) : (
              <>
                <View style={styles.cardTop}>
                  <View style={styles.grow}>{of('title').map((c) => <Cell key={c.key} strong>{c.cell(r)}</Cell>)}</View>
                  {of('value').map((c) => <Cell key={c.key} strong right>{c.cell(r)}</Cell>)}
                </View>
                <View style={styles.cardLines}>
                  {of('line').map((c) => {
                    const v = c.cell(r);
                    if (v == null || v === '' || v === '—') return null;
                    return typeof v === 'string' || typeof v === 'number' ? (
                      <Text key={c.key} variant="bodySmall" style={styles.muted}>{v}</Text>
                    ) : (
                      <View key={c.key}>{v}</View>
                    );
                  })}
                </View>
              </>
            )}
          </Pressable>
          {action ? <View style={[wide ? { flex: action.flex ?? 1 } : null, styles.action]}>{action.render(r)}</View> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { backgroundColor: '#FFFFFF', borderRadius: radius.lg, borderWidth: 1, borderColor: palette.line, overflow: 'hidden' },
  line: { flexDirection: 'row', alignItems: 'center' },
  border: { borderTopWidth: 1, borderTopColor: palette.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: 12 },
  headRow: { paddingVertical: 10 },
  headAction: { paddingRight: spacing.md },
  head: { backgroundColor: palette.canvas, borderBottomWidth: 1, borderBottomColor: palette.line },
  headText: { color: palette.muted, fontWeight: '600' },
  number: { textAlign: 'right', fontVariant: ['tabular-nums'] },
  strong: { fontWeight: '700' },
  end: { alignItems: 'flex-end' },
  hover: { backgroundColor: palette.canvas },
  card: { paddingHorizontal: spacing.lg, paddingVertical: 12, gap: 4 },
  cardTop: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  cardLines: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: 2, alignItems: 'center' },
  grow: { flex: 1 },
  muted: { color: palette.muted },
  action: { alignItems: 'flex-end', paddingRight: spacing.md },
});
