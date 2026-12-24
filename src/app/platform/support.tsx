import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { adminTickets, TICKET_CATEGORIES, TICKET_PRIORITIES, type Ticket, type TicketCategory, type TicketPriority } from '@/api/support';
import { useActive } from '@/auth/AuthProvider';
import { ChipFilter, countActive, FilterBar, TabChips } from '@/components/filters';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { TicketRow } from '@/features/support/TicketList';
import { matchesSearch } from '@/lib/filters';
import { useAsync } from '@/lib/useAsync';

const VIEWS = ['open', 'mine', 'waiting', 'done'] as const;
type View_ = (typeof VIEWS)[number];

export function inView(x: Ticket, v: View_, me: string | null): boolean {
  const done = x.status === 'solved' || x.status === 'closed';
  if (v === 'done') return done;
  if (v === 'waiting') return x.status === 'waiting';
  if (v === 'mine') return !done && x.assignee_id === me;
  return x.status === 'open' || x.status === 'in_progress';
}

/** Platform: requests of all centres, most urgent first. */
export default function PlatformSupportScreen() {
  const { t } = useTranslation();
  const { profileId } = useActive();
  const list = useAsync(() => adminTickets(), []);
  const [view, setView] = useState<View_>('open');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<TicketCategory | null>(null);
  const [priority, setPriority] = useState<TicketPriority | null>(null);
  return (
    <Screen testID="platform-support" refreshing={list.loading} onRefresh={list.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('support.title') }} />
      <AsyncView state={list}>
        {(rows) => {
          const shown = rows.filter((x) => inView(x, view, profileId) && (!category || x.category === category) && (!priority || x.priority === priority) && matchesSearch(q, x.number, x.subject, x.centre_name, x.requester));
          return (
            <>
              <TabChips testID="tickets-view" value={view} onChange={setView} tabs={VIEWS.map((v) => ({ value: v, label: t(`support.view.${v}`), count: v === 'done' ? undefined : rows.filter((x) => inView(x, v, profileId)).length }))} />
              <FilterBar testID="tickets-filter" search={q} onSearch={setQ} placeholder={t('support.search')} active={countActive(category, priority)} onReset={() => { setCategory(null); setPriority(null); }}>
                <ChipFilter label={t('support.category_label')} value={category} onChange={setCategory} options={TICKET_CATEGORIES.map((v) => ({ value: v, label: t(`support.category.${v}`) }))} testID="tickets-category" />
                <ChipFilter label={t('support.priority_label')} value={priority} onChange={setPriority} options={TICKET_PRIORITIES.map((v) => ({ value: v, label: t(`support.priority.${v}`) }))} testID="tickets-priority" />
              </FilterBar>
              {shown.length ? <View style={styles.list}>{shown.map((x) => <TicketRow key={x.id} x={x} platform />)}</View> : <EmptyState icon="lifebuoy" title={t('support.none')} />}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: 8 } });
