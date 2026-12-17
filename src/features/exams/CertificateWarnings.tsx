import React from 'react';
import { useTranslation } from 'react-i18next';
import { List } from 'react-native-paper';

import { certificateWarnings, PROVIDER_LABELS } from '@/api/exams';
import { AsyncView, SectionTitle, StatusChip } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

const COLORS = { warn_10_months: '#B45309', warn_11_months: '#E65100', expired: '#C62828' } as const;

/** Official certificates close to the 12-month limit many embassies apply. */
export function CertificateWarnings({ centreId, showNames }: { centreId?: string | null; showNames?: boolean }) {
  const { t } = useTranslation();
  const state = useAsync(() => certificateWarnings(centreId), [centreId]);
  return (
    <AsyncView state={state}>
      {(rows) =>
        rows.length === 0 ? null : (
          <>
            <SectionTitle>{t('exams.cert.title')}</SectionTitle>
            {rows.map((r) => (
              <List.Item
                key={r.id}
                testID="cert-warning"
                title={`${showNames ? `${r.full_name} · ` : ''}${PROVIDER_LABELS[r.provider] ?? r.provider} ${r.level}`}
                description={t('exams.cert.valid_until', { date: formatDate(r.valid_until) })}
                left={(p) => <List.Icon {...p} icon="certificate-outline" />}
                right={() => <StatusChip label={t(`exams.cert.${r.validity}`)} color={COLORS[r.validity]} />}
                onPress={() => undefined}
              />
            ))}
          </>
        )
      }
    </AsyncView>
  );
}
