import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Searchbar, Text } from 'react-native-paper';

import { type AdminCentre, listAdminCentres } from '@/api/admin';
import { AsyncView, EmptyState, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

export const CENTRE_STATUS_COLORS: Record<string, string> = { active: '#0F9D58', suspended: '#C62828' };

/** Case-insensitive filter on name, city and owner names. */
export function filterCentres(rows: AdminCentre[], q: string): AdminCentre[] {
  const s = q.trim().toLowerCase();
  if (!s) return rows;
  return rows.filter((c) => [c.name, c.city, ...c.owners.map((o) => o.name)].some((v) => v.toLowerCase().includes(s)));
}

function CentreCard({ c }: { c: AdminCentre }) {
  const { t } = useTranslation();
  return (
    <Card mode="outlined" testID={`centre-${c.id}`} onPress={() => router.push(`/platform/centre/${c.id}`)}>
      <Card.Title
        title={c.name}
        subtitle={`${c.city} · ${c.owners.map((o) => o.name).join(', ') || t('platform.no_owner')}`}
        right={() => <StatusChip label={t(`platform.status.${c.status}`)} color={CENTRE_STATUS_COLORS[c.status]} />}
      />
      <Card.Content>
        <Text variant="bodySmall">
          {t('platform.centre_line', {
            students: c.students,
            staff: c.staff,
            classes: c.active_classes,
            income: formatXAF(c.income_month),
            commission: formatXAF(c.platform_commission_month),
          })}
        </Text>
        <Text variant="bodySmall">
          {t('platform.last_login')}: {c.last_login_at ? formatDate(c.last_login_at) : '–'}
          {c.limits.max_students ? ` · ${t('platform.max_students')}: ${c.students}/${c.limits.max_students}` : ''}
        </Text>
      </Card.Content>
    </Card>
  );
}

/** Super admin "Platform" tab: centres + entry points to users, broadcast and exam sources. */
export function PlatformConsole() {
  const { t } = useTranslation();
  const centres = useAsync(() => listAdminCentres(), []);
  const [q, setQ] = useState('');
  return (
    <Screen testID="platform-screen" refreshing={centres.loading} onRefresh={centres.reload}>
      <Row>
        <Button mode="contained" icon="domain-plus" onPress={() => router.push('/platform/centre/new')} testID="platform-new-centre">
          {t('platform.new_centre')}
        </Button>
        <Button mode="outlined" icon="account-search" onPress={() => router.push('/platform/users')} testID="platform-users">
          {t('platform.users')}
        </Button>
        <Button mode="outlined" icon="bullhorn-outline" onPress={() => router.push('/platform/broadcast')} testID="platform-broadcast">
          {t('platform.broadcast')}
        </Button>
        <Button mode="outlined" icon="calendar-sync" onPress={() => router.push('/platform/exams')} testID="platform-exams">
          {t('platform.exam_sources')}
        </Button>
        <Button mode="outlined" icon="domain" onPress={() => router.push('/platform/organisations')} testID="platform-orgs-open">
          {t('org.platform_title')}
        </Button>
        <Button mode="outlined" icon="bookshelf" onPress={() => router.push('/platform/books')} testID="platform-books-open">
          {t('books.platform_title')}
        </Button>
        <Button mode="outlined" icon="tag-multiple-outline" onPress={() => router.push('/platform/plans')} testID="platform-plans-open">
          {t('plan.platform_title')}
        </Button>
        <Button mode="outlined" icon="wallet-outline" onPress={() => router.push('/platform/wallets')} testID="platform-wallets-open">
          {t('wallet.platform_title')}
        </Button>
      </Row>
      <SectionTitle>{t('platform.centres')}</SectionTitle>
      <Searchbar value={q} onChangeText={setQ} placeholder={t('platform.search_centres')} testID="centre-search" />
      <AsyncView state={centres}>
        {(rows) => {
          const list = filterCentres(rows, q);
          return list.length === 0 ? <EmptyState icon="domain" title={t('platform.no_centres')} /> : <>{list.map((c) => <CentreCard key={c.id} c={c} />)}</>;
        }}
      </AsyncView>
    </Screen>
  );
}
