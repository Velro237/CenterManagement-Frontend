import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, List, SegmentedButtons, Switch, Text, TextInput } from 'react-native-paper';

import {
  adminSetModules,
  type CentreConfigData,
  getCentreConfig,
  type MaterialsModel,
  materialsStatement,
  MODULE_KEYS,
  recordMaterialsPayment,
} from '@/api/centreConfig';
import { AsyncView, Row } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { formatXAF, isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

function ModulesForm({ centreId, data, onSaved }: { centreId: string; data: CentreConfigData; onSaved: () => void }) {
  const { t } = useTranslation();
  const [mods, setMods] = useState<Record<string, boolean>>(() => Object.fromEntries(MODULE_KEYS.map((k) => [k, !!data.modules[k]])));
  const [model, setModel] = useState<MaterialsModel>(data.materials_model);
  const [price, setPrice] = useState(String(data.wholesale_price ?? 2000));
  const [reason, setReason] = useState('');
  const a = useAction();
  const priceOk = /^\d+$/.test(price.trim());
  return (
    <Card mode="outlined" testID="platform-modules">
      <Card.Title title={t('modules.title')} subtitle={t('modules.platform_hint')} subtitleNumberOfLines={3} />
      <Card.Content style={{ gap: 4 }}>
        {MODULE_KEYS.map((k) => (
          <List.Item
            key={k}
            title={t(`modules.key.${k}`)}
            right={() => <Switch testID={`platform-module-${k}`} value={mods[k]} onValueChange={(v) => setMods((x) => ({ ...x, [k]: v }))} />}
          />
        ))}
        <Text variant="titleSmall">{t('materials.title')}</Text>
        <SegmentedButtons
          value={model}
          onValueChange={(v) => setModel(v as MaterialsModel)}
          buttons={[
            { value: 'student_pays', label: t('materials.model_short.student_pays'), testID: 'materials-student-pays' },
            { value: 'centre_wholesale', label: t('materials.model_short.centre_wholesale'), testID: 'materials-wholesale' },
          ]}
        />
        <Text variant="bodySmall">{t(`materials.model.${model}`)}</Text>
        {model === 'centre_wholesale' ? (
          <TextInput testID="wholesale-price" mode="outlined" label={t('materials.wholesale_price')} value={price} onChangeText={setPrice} keyboardType="number-pad" />
        ) : null}
        <TextInput testID="modules-reason" mode="outlined" label={t('modules.reason')} value={reason} onChangeText={setReason} />
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode="contained-tonal"
          testID="save-modules"
          loading={a.busy}
          disabled={a.busy || !priceOk || reason.trim().length < 3}
          onPress={async () => {
            const ok = await a.run(async () => {
              await adminSetModules(centreId, mods, model, Number(price), reason.trim());
              return true;
            });
            if (ok) {
              setReason('');
              onSaved();
            }
          }}
        >
          {t('common.save')}
        </Button>
      </Card.Content>
    </Card>
  );
}

function MaterialsStatementCard({ centreId }: { centreId: string }) {
  const { t } = useTranslation();
  const st = useAsync(() => materialsStatement(centreId), [centreId]);
  const [amount, setAmount] = useState('');
  const [ref, setRef] = useState('');
  const a = useAction();
  return (
    <AsyncView state={st}>
      {(d) => {
        const row = d.centres[0];
        if (!row) return null;
        return (
          <Card mode="outlined" testID="materials-statement">
            <Card.Title title={t('materials.statement', { month: d.month })} />
            <Card.Content style={{ gap: 6 }}>
              <Text testID="materials-due">
                {t('materials.statement_line', { passes: row.passes, due: formatXAF(row.amount_due), paid: formatXAF(row.paid), balance: formatXAF(row.balance) })}
              </Text>
              <Row>
                <TextInput testID="materials-pay-amount" style={{ flex: 1 }} mode="outlined" label={t('payment.amount')} value={amount} onChangeText={setAmount} keyboardType="number-pad" />
                <TextInput style={{ flex: 1 }} mode="outlined" label={t('payment.reference')} value={ref} onChangeText={setRef} />
              </Row>
              {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
              <Button
                mode="outlined"
                icon="cash-check"
                testID="materials-pay"
                disabled={a.busy || !/^\d+$/.test(amount.trim()) || Number(amount) <= 0}
                onPress={async () => {
                  const ok = await a.run(() => recordMaterialsPayment(centreId, isoDate(), Number(amount), 'momo', ref.trim() || undefined));
                  if (ok) {
                    setAmount('');
                    setRef('');
                    await st.reload();
                  }
                }}
              >
                {t('materials.record_payment')}
              </Button>
            </Card.Content>
          </Card>
        );
      }}
    </AsyncView>
  );
}

/** Platform: module switches, materials model, wholesale statement for one centre. */
export function CentreModulesCard({ centreId }: { centreId: string }) {
  const cfg = useAsync(() => getCentreConfig(centreId), [centreId]);
  const [k, setK] = useState(0);
  return (
    <>
      <AsyncView state={cfg}>
        {(d) => (
          <ModulesForm
            key={k}
            centreId={centreId}
            data={d}
            onSaved={() => {
              void cfg.reload().then(() => setK((x) => x + 1));
            }}
          />
        )}
      </AsyncView>
      {cfg.data?.materials_model === 'centre_wholesale' ? <MaterialsStatementCard key={`ms:${k}`} centreId={centreId} /> : null}
    </>
  );
}
