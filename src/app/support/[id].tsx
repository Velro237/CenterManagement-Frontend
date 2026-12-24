import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Checkbox, HelperText, Text, TextInput } from 'react-native-paper';

import { adminUpdateTicket, closeTicket, replyTicket, TICKET_PRIORITIES, TICKET_STATUSES, type TicketPriority, type TicketStatus, ticketThread } from '@/api/support';
import { AsyncView, Panel, Row, Screen, StatusChip } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';
import { PRIORITY_COLORS, TICKET_COLORS } from '@/features/support/TicketList';
import { formatDateTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { palette } from '@/theme';

/** One request with its conversation. The platform side also sets status, priority and who answers, and writes internal notes. */
export default function TicketScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => ticketThread(id!), [id], !!id);
  const [body, setBody] = useState('');
  const [internal, setInternal] = useState(false);
  const a = useAction();
  const act = async (fn: () => Promise<unknown>) => {
    const ok = await a.run(async () => { await fn(); return true; });
    if (ok) await state.reload();
    return ok;
  };
  return (
    <Screen testID="ticket-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: state.data ? `#${state.data.number}` : t('support.title') }} />
      <AsyncView state={state}>
        {(x) => {
          const platform = x.side === 'platform';
          const done = x.status === 'solved' || x.status === 'closed';
          return (
            <>
              <Panel title={x.subject}>
                <Row>
                  <StatusChip label={t(`support.status.${x.status}`)} color={TICKET_COLORS[x.status]} />
                  <StatusChip label={t(`support.priority.${x.priority}`)} color={PRIORITY_COLORS[x.priority]} />
                  <Text variant="bodySmall" style={styles.muted}>{[t(`support.category.${x.category}`), x.centre_name, x.requester, formatDateTime(x.created_at)].join(' · ')}</Text>
                </Row>
                {platform ? (
                  <Row>
                    <Picker testID="ticket-status" label={t('common.status')} value={x.status} onChange={(status: TicketStatus) => void act(() => adminUpdateTicket(x.id, { status }))} options={TICKET_STATUSES.map((v) => ({ value: v, label: t(`support.status.${v}`) }))} />
                    <Picker testID="ticket-priority" label={t('support.priority_label')} value={x.priority} onChange={(priority: TicketPriority) => void act(() => adminUpdateTicket(x.id, { priority }))} options={TICKET_PRIORITIES.map((v) => ({ value: v, label: t(`support.priority.${v}`) }))} />
                    <Picker testID="ticket-assignee" label={t('support.assignee')} value={x.assignee_id} onChange={(assignee) => void act(() => adminUpdateTicket(x.id, { assignee }))} options={(x.team ?? []).map((p) => ({ value: p.id, label: p.name }))} />
                    <Button icon="domain" onPress={() => router.push(`/platform/centre/${x.centre_id}`)} testID="ticket-centre">{t('platform.centre')}</Button>
                  </Row>
                ) : null}
              </Panel>
              {x.messages.map((m) => (
                <View key={m.id} style={[styles.msg, m.from_platform === platform ? styles.own : styles.other, m.internal && styles.internal]} testID={m.internal ? 'ticket-internal' : 'ticket-message'}>
                  <Text variant="labelSmall" style={styles.muted}>
                    {[m.from_platform ? `${m.author} (${t('support.platform_team')})` : m.author, formatDateTime(m.created_at), m.internal ? t('support.internal') : null].filter(Boolean).join(' · ')}
                  </Text>
                  <Text selectable>{m.body}</Text>
                </View>
              ))}
              <Panel>
                {done ? <Text style={styles.muted}>{t('support.reopen_hint')}</Text> : null}
                <TextInput mode="outlined" multiline numberOfLines={3} maxLength={5000} label={t(internal ? 'support.internal' : 'support.answer')} value={body} onChangeText={setBody} testID="ticket-reply" />
                {platform ? <Checkbox.Item label={t('support.internal_hint')} status={internal ? 'checked' : 'unchecked'} onPress={() => setInternal((v) => !v)} testID="ticket-internal-toggle" /> : null}
                {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
                <Row>
                  <Button
                    mode="contained"
                    icon={internal ? 'note-plus-outline' : 'send'}
                    loading={a.busy}
                    disabled={a.busy || !body.trim()}
                    testID="ticket-send"
                    onPress={async () => { if (await act(() => replyTicket(x.id, body, internal))) { setBody(''); setInternal(false); } }}
                  >
                    {t(internal ? 'common.save' : 'common.submit')}
                  </Button>
                  {!done ? <Button icon="check" disabled={a.busy} onPress={() => void act(() => closeTicket(x.id))} testID="ticket-close">{t('support.mark_solved')}</Button> : null}
                </Row>
              </Panel>
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: palette.muted },
  msg: { maxWidth: '86%', padding: 12, borderRadius: 14, gap: 4 },
  own: { alignSelf: 'flex-end', backgroundColor: palette.brandSoft },
  other: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF' },
  internal: { backgroundColor: palette.warningSoft },
});
