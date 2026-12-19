import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banner, Button, List } from 'react-native-paper';

import { listPendingChanges, listSources, reviewAll, reviewChange, runFetch, type FetchResult } from '@/api/exams';
import { AsyncView, EmptyState, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

import { ChangeCard } from './ChangeReview';
import { errorText } from '@/lib/errors';

const STATUS_COLORS: Record<string, string> = { ok: '#0F9D58', error: '#C62828', empty: '#B45309', never: '#757575' };

export function AdminHome() {
  const { t } = useTranslation();
  const sources = useAsync(() => listSources(), []);
  const changes = useAsync(() => listPendingChanges(), []);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<FetchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const doFetch = async (id?: string) => {
    setBusy(true);
    setError(null);
    try {
      setResults(await runFetch(id));
      await Promise.all([sources.reload(), changes.reload()]);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  const review = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await changes.reload();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="admin-screen" refreshing={sources.loading} onRefresh={() => void Promise.all([sources.reload(), changes.reload()])}>
      {error ? <Banner visible icon="alert">{error}</Banner> : null}
      {results ? (
        <Banner visible icon="sync" testID="fetch-results" actions={[{ label: t('common.close'), onPress: () => setResults(null) }]}>
          {results.map((r) => `${r.name}: ${t(`admin.status.${r.status}`)}${r.status === 'ok' ? ` (+${r.new} / ~${r.changed} / −${r.removed})` : ''}`).join('\n')}
        </Banner>
      ) : null}
      <SectionTitle
        right={
          <Button mode="contained" icon="cloud-download" loading={busy} disabled={busy} onPress={() => doFetch()} testID="fetch-all">
            {t('admin.fetch_all')}
          </Button>
        }
      >
        {t('admin.sources')}
      </SectionTitle>
      <AsyncView state={sources}>
        {(rows) => (
          <>
            {rows.map((s) => (
              <List.Item
                key={s.id}
                testID={`source-${s.id}`}
                title={s.name}
                description={`${s.url ?? t('admin.no_url')}${s.last_fetched_at ? ` · ${formatDate(s.last_fetched_at)}` : ''}${s.last_session_count != null ? ` · ${s.last_session_count}` : ''}${s.last_error ? ` · ${s.last_error}` : ''}`}
                descriptionNumberOfLines={2}
                left={(p) => <List.Icon {...p} icon={s.active ? 'web' : 'web-off'} />}
                right={() => (
                  <Row>
                    <StatusChip label={t(`admin.status.${s.last_status}`)} color={STATUS_COLORS[s.last_status]} />
                    {s.url ? (
                      <Button compact onPress={() => doFetch(s.id)} disabled={busy} testID={`fetch-${s.id}`}>
                        {t('admin.fetch')}
                      </Button>
                    ) : null}
                  </Row>
                )}
                onPress={() => undefined}
              />
            ))}
          </>
        )}
      </AsyncView>

      <SectionTitle
        right={
          <Button icon="plus" onPress={() => router.push('/exam-session/new')} testID="manual-entry">
            {t('admin.manual_entry')}
          </Button>
        }
      >
        {t('admin.pending')}
      </SectionTitle>
      <AsyncView state={changes}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon="check-all" title={t('admin.no_pending')} />
          ) : (
            <>
              <Row>
                <Button mode="outlined" icon="check-all" disabled={busy} onPress={() => review(() => reviewAll(true))} testID="approve-all">
                  {t('admin.approve_all', { count: rows.length })}
                </Button>
                <Button icon="close" disabled={busy} onPress={() => review(() => reviewAll(false))} testID="reject-all">
                  {t('admin.reject_all')}
                </Button>
              </Row>
              {rows.map((c) => (
                <ChangeCard key={c.id} c={c} busy={busy} onReview={(ok) => review(() => reviewChange(c.id, ok))} />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
