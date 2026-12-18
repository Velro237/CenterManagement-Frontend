import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, TextInput } from 'react-native-paper';

import { transferStudent, transferTargets } from '@/api/gaps';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';
import { formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Student page: move the student to another branch of the network (shown only when there is one the caller owns). */
export function TransferCard({ centreId, studentId, onDone }: { centreId: string; studentId: string; onDone: () => void }) {
  const { t } = useTranslation();
  const targets = useAsync(() => transferTargets(centreId), [centreId]);
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState('');
  const [cls, setCls] = useState('');
  const [reason, setReason] = useState('');
  const [result, setResult] = useState<{ open_balance: number; closed: number } | null>(null);
  const a = useAction();
  const list = targets.data ?? [];
  if (!list.length) return null;
  const target = list.find((x) => x.id === to);
  if (result)
    return (
      <Card mode="outlined" testID="transfer-done">
        <Card.Title title={t('transfer.done', { centre: target?.name ?? '' })} />
        <Card.Content>
          <HelperText type="info">{t('transfer.closed', { count: result.closed })}</HelperText>
          {result.open_balance ? <HelperText type="info">{t('transfer.balance_stays', { amount: formatXAF(result.open_balance) })}</HelperText> : null}
        </Card.Content>
      </Card>
    );
  if (!open)
    return (
      <Button mode="outlined" icon="swap-horizontal" onPress={() => setOpen(true)} testID="transfer-open" style={{ alignSelf: 'flex-start' }}>
        {t('transfer.title')}
      </Button>
    );
  return (
    <Card mode="outlined" testID="transfer-card">
      <Card.Title title={t('transfer.title')} subtitle={t('transfer.hint')} subtitleNumberOfLines={3} />
      <Card.Content style={{ gap: 8 }}>
        <Picker
          label={t('transfer.to')}
          value={to}
          onChange={(v) => (setTo(v), setCls(''))}
          testID="transfer-to"
          options={list.map((x) => ({ value: x.id, label: x.name }))}
        />
        {target ? (
          <Picker
            label={t('transfer.class')}
            value={cls}
            onChange={setCls}
            testID="transfer-class"
            options={[{ value: '', label: t('transfer.no_class') }, ...target.classes.map((k) => ({ value: k.id, label: k.name }))]}
          />
        ) : null}
        <TextInput dense mode="outlined" label={t('transfer.reason')} value={reason} onChangeText={setReason} testID="transfer-reason" />
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode="contained"
          icon="swap-horizontal"
          testID="transfer-save"
          disabled={!to || reason.trim().length < 3 || a.busy}
          loading={a.busy}
          onPress={async () => {
            const r = await a.run(() => transferStudent(studentId, centreId, to, reason, cls || undefined));
            if (r) {
              setResult({ open_balance: r.open_balance, closed: r.closed_enrolments });
              onDone();
            }
          }}
        >
          {t('transfer.confirm')}
        </Button>
        <Button onPress={() => setOpen(false)}>{t('common.cancel')}</Button>
      </Card.Content>
    </Card>
  );
}
