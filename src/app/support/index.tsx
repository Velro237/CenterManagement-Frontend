import { Redirect, router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { centreTickets, openTicket, TICKET_CATEGORIES, TICKET_PRIORITIES, type TicketCategory, type TicketPriority } from '@/api/support';
import { useActive } from '@/auth/AuthProvider';
import { ChipFilter } from '@/components/filters';
import { AsyncView, EmptyState, Panel, Row, Screen, SectionTitle } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { TicketRow } from '@/features/support/TicketList';
import { useAsync } from '@/lib/useAsync';
import { isPlatformRole, type Role } from '@/navigation/roles';
import { palette } from '@/theme';

const STAFF: Role[] = ['owner', 'front_desk', 'teacher', 'tutor', 'director_viewer'];

/** Staff of a centre: write to the platform and follow the own requests (owners: all requests of the centre). */
export default function SupportScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const staff = !!role && STAFF.includes(role);
  const list = useAsync(() => centreTickets(centreId!), [centreId], !!centreId && staff);
  const [form, setForm] = useState<{ subject: string; body: string; category: TicketCategory; priority: TicketPriority } | null>(null);
  const a = useAction();
  if (isPlatformRole(role)) return <Redirect href="/platform/support" />;
  if (!staff) return <Redirect href="/home" />;
  return (
    <Screen testID="support-screen" refreshing={list.loading} onRefresh={list.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('support.title') }} />
      <Row>
        <Text style={styles.hint}>{t('support.hint')}</Text>
        {!form ? <Button mode="contained" icon="message-plus-outline" onPress={() => setForm({ subject: '', body: '', category: 'question', priority: 'normal' })} testID="support-new">{t('support.new')}</Button> : null}
      </Row>
      {form ? (
        <Panel title={t('support.new')} icon="message-plus-outline">
          <TextInput mode="outlined" label={t('support.subject')} value={form.subject} maxLength={200} onChangeText={(subject) => setForm({ ...form, subject })} testID="support-subject" />
          <TextInput mode="outlined" label={t('support.message')} value={form.body} maxLength={5000} multiline numberOfLines={5} onChangeText={(body) => setForm({ ...form, body })} testID="support-body" />
          <ChipFilter showAll={false} label={t('support.category_label')} value={form.category} onChange={(v) => setForm({ ...form, category: v ?? 'question' })} options={TICKET_CATEGORIES.map((v) => ({ value: v, label: t(`support.category.${v}`) }))} testID="support-category" />
          <ChipFilter showAll={false} label={t('support.priority_label')} value={form.priority} onChange={(v) => setForm({ ...form, priority: v ?? 'normal' })} options={TICKET_PRIORITIES.map((v) => ({ value: v, label: t(`support.priority.${v}`) }))} testID="support-priority" />
          {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
          <Row>
            <Button onPress={() => setForm(null)}>{t('common.cancel')}</Button>
            <Button
              mode="contained"
              icon="send"
              loading={a.busy}
              disabled={a.busy || form.subject.trim().length < 3 || !form.body.trim()}
              testID="support-send"
              onPress={async () => {
                const id = await a.run(() => openTicket(centreId!, form));
                if (!id) return;
                setForm(null);
                void list.reload();
                router.push(`/support/${id}`);
              }}
            >
              {t('common.submit')}
            </Button>
          </Row>
        </Panel>
      ) : null}
      <SectionTitle>{t(role === 'owner' ? 'support.of_centre' : 'support.mine')}</SectionTitle>
      <AsyncView state={list}>
        {(rows) => (rows.length ? <View style={styles.list}>{rows.map((x) => <TicketRow key={x.id} x={x} />)}</View> : <EmptyState icon="lifebuoy" title={t('support.none')} />)}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({ hint: { flex: 1, minWidth: 220, color: palette.muted }, list: { gap: 8 } });
