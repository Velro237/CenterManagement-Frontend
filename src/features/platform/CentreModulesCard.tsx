import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, SegmentedButtons, Switch, Text, TextInput } from 'react-native-paper';

import {
  adminSetModules,
  type CentreConfigData,
  getCentreConfig,
  type MaterialsModel,
  materialsStatement,
  MODULE_KEYS,
  type ModuleKey,
  recordMaterialsPayment,
} from '@/api/centreConfig';
import { AsyncView, Panel, Row } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { formatXAF, isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { palette } from '@/theme';

/** Each switch saves at once; the switch shows what the server stored. */
function ModulesForm({ centreId, data, onSaved }: { centreId: string; data: CentreConfigData; onSaved: () => void }) {
  const { t } = useTranslation();
  const [mods, setMods] = useState(data.modules);
  const [saved, setSaved] = useState<string | null>(null);
  const [model, setModel] = useState<MaterialsModel>(data.materials_model);
  const [price, setPrice] = useState(String(data.wholesale_price ?? 2000));
  const a = useAction();
  const priceOk = /^\d+$/.test(price.trim());
  const materialsChanged = model !== data.materials_model || (model === 'centre_wholesale' && price.trim() !== String(data.wholesale_price ?? 2000));
  const toggle = async (k: ModuleKey, on: boolean) => {
    setSaved(null);
    const next = await a.run(() => adminSetModules(centreId, { [k]: on }));
    if (!next) return;
    setMods(next.modules);
    setSaved(k);
    onSaved();
  };
  return (
    <Panel title={t('modules.title')} icon="puzzle-outline" testID="platform-modules">
      <Text variant="bodySmall" style={{ color: palette.muted }}>{t('modules.platform_hint')}</Text>
      {a.error ? <HelperText type="error" testID="modules-error">{a.error}</HelperText> : null}
      <View style={styles.grid}>
        {MODULE_KEYS.map((k) => (
          <View key={k} style={styles.module}>
            <Text style={styles.flex}>{t(`modules.key.${k}`)}</Text>
            {saved === k ? <Text variant="bodySmall" style={{ color: palette.success }} testID={`module-saved-${k}`}>{t('common.saved')}</Text> : null}
            <Switch testID={`platform-module-${k}`} value={!!mods[k]} disabled={a.busy} onValueChange={(v) => void toggle(k, v)} />
          </View>
        ))}
      </View>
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
      {materialsChanged ? (
        <Button
          mode="contained-tonal"
          testID="save-materials"
          loading={a.busy}
          disabled={a.busy || !priceOk}
          onPress={async () => { if (await a.run(() => adminSetModules(centreId, {}, model, Number(price)))) onSaved(); }}
        >
          {t('common.save')}
        </Button>
      ) : null}
    </Panel>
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
export function CentreModulesCard({ centreId, billing = true }: { centreId: string; billing?: boolean }) {
  const cfg = useAsync(() => getCentreConfig(centreId), [centreId]);
  return (
    <>
      <AsyncView state={cfg}>
        {(d) => <ModulesForm key={JSON.stringify([d.materials_model, d.wholesale_price])} centreId={centreId} data={d} onSaved={() => void cfg.reload()} />}
      </AsyncView>
      {billing && cfg.data?.materials_model === 'centre_wholesale' ? <MaterialsStatementCard centreId={centreId} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 4 },
  module: { flexDirection: 'row', alignItems: 'center', gap: 8, flexGrow: 1, flexBasis: 280, minHeight: 44 },
});
