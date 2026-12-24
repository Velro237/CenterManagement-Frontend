import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import type { Ticket, TicketPriority, TicketStatus } from '@/api/support';
import { StatusChip } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { palette } from '@/theme';

export const TICKET_COLORS: Record<TicketStatus, string> = { open: '#DC2626', in_progress: '#D97706', waiting: '#0284C7', solved: '#0F9D58', closed: '#64748B' };
export const PRIORITY_COLORS: Record<TicketPriority, string> = { low: '#64748B', normal: '#64748B', high: '#D97706', urgent: '#DC2626' };

export function TicketRow({ x, platform }: { x: Ticket; platform?: boolean }) {
  const { t } = useTranslation();
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} accessibilityRole="link" onPress={() => router.push(`/support/${x.id}`)} testID={`ticket-${x.id}`}>
      <View style={styles.flex}>
        <Text style={styles.subject} numberOfLines={1}>{`#${x.number} ${x.subject}`}</Text>
        <Text variant="bodySmall" style={styles.muted} numberOfLines={2}>
          {[platform ? x.centre_name : null, x.requester, t(`support.category.${x.category}`), formatDateTime(x.last_message_at), platform && x.assignee ? t('support.assigned', { name: x.assignee }) : null].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {x.priority === 'high' || x.priority === 'urgent' ? <StatusChip label={t(`support.priority.${x.priority}`)} color={PRIORITY_COLORS[x.priority]} /> : null}
      <StatusChip label={t(`support.status.${x.status}`)} color={TICKET_COLORS[x.status]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: palette.line },
  pressed: { backgroundColor: palette.brandSoft },
  flex: { flex: 1, minWidth: 220 },
  subject: { fontWeight: '700' },
  muted: { color: palette.muted },
});
