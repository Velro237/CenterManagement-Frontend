import { router, Stack, useFocusEffect } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Chip, List, Searchbar } from 'react-native-paper';

import { type CaseKind, listCases, PAGE, stageLabel } from '@/api/cases';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen } from '@/components/ui';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';

/** Contracts and visa files of the centre (owner, front desk), one page at a time. */
export default function CasesScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const [kind, setKind] = useState<CaseKind | null>(null);
  const [status, setStatus] = useState<'open' | 'closed'>('open');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const list = useAsync(() => listCases(centreId!, { kind, status, search, page }), [centreId, kind, status, search, page], !!centreId);
  useReloadOnReturn(list.reload, useFocusEffect);
  const filter = (fn: () => void) => {
    fn();
    setPage(0);
  };
  return (
    <Screen testID="cases-screen" refreshing={list.loading} onRefresh={list.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('cases.title') }} />
      <Searchbar placeholder={t('cases.search')} value={search} onChangeText={(v) => filter(() => setSearch(v))} testID="cases-search" />
      <Row>
        <Chip selected={kind === null} onPress={() => filter(() => setKind(null))}>
          {t('cases.all')}
        </Chip>
        <Chip selected={kind === 'contract'} onPress={() => filter(() => setKind('contract'))} testID="cases-kind-contract">
          {t('cases.kind.contract')}
        </Chip>
        <Chip selected={kind === 'visa'} onPress={() => filter(() => setKind('visa'))} testID="cases-kind-visa">
          {t('cases.kind.visa')}
        </Chip>
        <Chip selected={status === 'closed'} onPress={() => filter(() => setStatus(status === 'open' ? 'closed' : 'open'))} testID="cases-closed">
          {t('cases.closed')}
        </Chip>
      </Row>
      {role === 'owner' ? (
        <Button mode="outlined" icon="cog-outline" onPress={() => router.push('/case-products')} testID="cases-products">
          {t('cases.products_title')}
        </Button>
      ) : null}
      <AsyncView state={list}>
        {(rows) => (
          <>
            {rows.length === 0 ? <EmptyState title={t('cases.none')} hint={t('cases.none_hint')} /> : null}
            {rows.map((c) => (
              <List.Item
                key={c.id}
                testID={`case-row-${c.id}`}
                title={`${c.student} · ${c.title}`}
                description={[
                  `${t(`cases.kind.${c.kind}`)} · ${stageLabel(t, { code: c.stage_code, name: c.stage_name })}`,
                  c.docs_missing ? t('cases.docs_missing', { count: c.docs_missing }) : t('cases.docs_complete'),
                  c.next_appointment ? t('cases.next_appointment', { date: formatDate(c.next_appointment) }) : null,
                  c.balance ? t('cases.balance', { amount: formatXAF(c.balance) }) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                descriptionNumberOfLines={3}
                left={(p) => <List.Icon {...p} icon={c.kind === 'visa' ? 'passport' : 'file-sign'} />}
                onPress={() => router.push(`/case/${c.id}`)}
              />
            ))}
            <Row>
              {page > 0 ? (
                <Button icon="chevron-left" onPress={() => setPage(page - 1)}>
                  {t('cases.prev')}
                </Button>
              ) : null}
              {rows.length === PAGE ? (
                <Button icon="chevron-right" onPress={() => setPage(page + 1)} testID="cases-next">
                  {t('common.next')}
                </Button>
              ) : null}
            </Row>
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
