import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Chip, HelperText, Text, TextInput } from 'react-native-paper';

import { AUDIT_ACTIONS, AUDIT_TABLES, type AuditFilter, type AuditRow, getAuditPage } from '@/api/polish';
import { useActive } from '@/auth/AuthProvider';
import { EmptyState, Row, Screen } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { AuditRowCard } from '@/features/polish/AuditRowCard';
import { useAsync } from '@/lib/useAsync';

const PAGE = 30;
const isIso = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Owner audit log viewer: filter by person, date, action and table; append-only log, read-only view. */
export default function AuditScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const [filter, setFilter] = useState<AuditFilter & { actorName?: string }>({});
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [more, setMore] = useState<AuditRow[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const page = useAsync(() => getAuditPage(centreId!, filter, 0, PAGE), [centreId, filter], !!centreId);
  const rows = [...(page.data?.rows ?? []), ...more];

  const apply = (f: Partial<AuditFilter & { actorName?: string }>) => {
    setMore([]);
    setFilter((x) => ({ ...x, ...f }));
  };
  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const r = await getAuditPage(centreId!, filter, rows.length, PAGE);
      setMore((m) => [...m, ...r.rows]);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <Screen testID="audit-screen" refreshing={page.loading} onRefresh={page.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('audit.title') }} />
      <Text variant="bodySmall">{t('audit.hint')}</Text>
      <Row style={{ flexWrap: 'wrap' }}>
        <Picker label={t('audit.action_label')} value={filter.action ?? '__all'} options={[{ value: '__all', label: t('common.all') }, ...AUDIT_ACTIONS.map((a) => ({ value: a, label: t(`audit.action.${a}`, { defaultValue: a }) }))]} onChange={(v) => apply({ action: v === '__all' ? null : v })} testID="audit-action" />
        <Picker label={t('audit.table_label')} value={filter.table ?? '__all'} options={[{ value: '__all', label: t('common.all') }, ...AUDIT_TABLES.map((a) => ({ value: a, label: t(`audit.table.${a}`, { defaultValue: a }) }))]} onChange={(v) => apply({ table: v === '__all' ? null : v })} testID="audit-table" />
      </Row>
      <Row>
        <TextInput dense mode="outlined" style={{ flex: 1 }} label={t('audit.from')} placeholder="2026-12-01" value={from} onChangeText={setFrom} testID="audit-from" />
        <TextInput dense mode="outlined" style={{ flex: 1 }} label={t('audit.to')} placeholder="2026-12-31" value={to} onChangeText={setTo} testID="audit-to" />
        <Button mode="contained-tonal" disabled={(!!from && !isIso(from)) || (!!to && !isIso(to))} onPress={() => apply({ from: from || null, to: to || null })} testID="audit-apply-dates">
          {t('audit.apply')}
        </Button>
      </Row>
      {filter.actor ? (
        <Chip icon="account" onClose={() => apply({ actor: null, actorName: undefined })} testID="audit-actor-chip">
          {filter.actorName}
        </Chip>
      ) : null}
      {page.error ? <HelperText type="error">{page.error.message}</HelperText> : null}
      {page.data ? (
        <Text variant="labelMedium" testID="audit-total">
          {t('audit.total', { count: page.data.total })}
        </Text>
      ) : null}
      {page.data && rows.length === 0 ? <EmptyState icon="text-box-search-outline" title={t('audit.none')} /> : null}
      {rows.map((r) => (
        <AuditRowCard key={r.id} r={r} onActor={(id, name) => apply({ actor: id, actorName: name })} />
      ))}
      {page.data && rows.length < page.data.total ? (
        <Button onPress={loadMore} loading={loadingMore} disabled={loadingMore} testID="audit-more">
          {t('audit.more')}
        </Button>
      ) : null}
    </Screen>
  );
}
