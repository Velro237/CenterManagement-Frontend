import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Chip, Text } from 'react-native-paper';

import type { AuditRow } from '@/api/polish';
import { formatDateTime } from '@/lib/format';

/** Short, human description of the changed values (no raw JSON for owners). */
export function describeChange(r: AuditRow): string[] {
  if (r.action === 'update' && r.changed_fields?.length) {
    return r.changed_fields.slice(0, 6).map((k) => `${k}: ${fmt(r.before?.[k])} → ${fmt(r.after?.[k])}`);
  }
  if (r.action === 'create' && r.after) {
    return ['amount', 'status', 'label', 'number', 'full_name', 'method'].filter((k) => r.after![k] != null).map((k) => `${k}: ${fmt(r.after![k])}`);
  }
  if (r.reason) return [r.reason];
  return [];
}
function fmt(v: unknown): string {
  if (v === null || v === undefined) return '∅';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return s.length > 40 ? `${s.slice(0, 37)}…` : s;
}

export function AuditRowCard({ r, onActor }: { r: AuditRow; onActor?: (id: string, name: string) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const lines = describeChange(r);
  return (
    <Card mode="outlined" onPress={() => setOpen((o) => !o)} testID="audit-row">
      <Card.Title
        title={`${t(`audit.action.${r.action}`, { defaultValue: r.action })} · ${r.table_name ? t(`audit.table.${r.table_name}`, { defaultValue: r.table_name }) : ''}`}
        subtitle={`${formatDateTime(r.at)} · ${r.actor_name ?? t('audit.unknown')}`}
        right={() =>
          r.actor_profile_id && onActor ? (
            <Chip compact style={{ marginRight: 8 }} onPress={() => onActor(r.actor_profile_id!, r.actor_name ?? '')} testID="audit-filter-actor">
              {t('audit.only_this_person')}
            </Chip>
          ) : null
        }
      />
      {lines.length || open ? (
        <Card.Content>
          {lines.map((l) => (
            <Text key={l} variant="bodySmall">
              {l}
            </Text>
          ))}
          {open ? (
            <Text variant="bodySmall" style={{ color: '#757575' }}>
              {t('audit.record', { id: r.record_id ?? '–' })}
              {r.ip ? ` · IP ${r.ip}` : ''}
            </Text>
          ) : null}
        </Card.Content>
      ) : null}
    </Card>
  );
}
