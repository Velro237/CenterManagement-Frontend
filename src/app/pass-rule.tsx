import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Checkbox, HelperText, List, Switch, Text, TextInput } from 'react-native-paper';

import { centrePassRule, setPassRule, type CentrePassRule } from '@/api/grades';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle } from '@/components/ui';
import { ruleText } from '@/features/results/ruleText';
import { errorText } from '@/lib/errors';
import { useAsync } from '@/lib/useAsync';

/** Owner: when does a student pass a level? Overall average and (optionally) a minimum in each of the four modules. */
export default function PassRuleScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const state = useAsync(() => centrePassRule(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="pass-rule-screen">
      <Stack.Screen options={{ headerShown: true, title: t('passrule.title') }} />
      <AsyncView state={state}>{(d) => <Editor data={d} centreId={centreId!} onSaved={state.reload} />}</AsyncView>
    </Screen>
  );
}

function Editor({ data, centreId, onSaved }: { data: CentrePassRule; centreId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const [mark, setMark] = useState(String(data.pass_mark));
  const [useModules, setUseModules] = useState(data.module_min_pct > 0);
  const [min, setMin] = useState(String(data.module_min_pct > 0 ? data.module_min_pct : 60));
  const [applyPlans, setApplyPlans] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const markN = Number(mark);
  const minN = useModules ? Number(min) : 0;
  const markOk = Number.isInteger(markN) && markN >= 1 && markN <= 100;
  const minOk = !useModules || (Number.isInteger(minN) && minN >= 1 && minN <= 100);
  const changed = markN !== data.pass_mark || minN !== data.module_min_pct || applyPlans;
  const differing = data.plans.filter((p) => p.pass_mark !== markN || p.module_min_pct !== minN);

  return (
    <>
      <Text variant="bodyMedium">{t('passrule.intro')}</Text>
      <Card mode="outlined">
        <Card.Content style={{ gap: 8 }}>
          <TextInput
            mode="outlined"
            keyboardType="number-pad"
            label={t('passrule.pass_mark')}
            value={mark}
            onChangeText={(v) => setMark(v.replace(/\D/g, ''))}
            editable={data.can_edit}
            right={<TextInput.Affix text="%" />}
            error={!markOk}
            testID="passrule-mark"
          />
          <HelperText type={markOk ? 'info' : 'error'}>{markOk ? t('passrule.pass_mark_hint') : t('passrule.range')}</HelperText>
          <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ flex: 1 }}>{t('passrule.use_modules')}</Text>
            <Switch value={useModules} onValueChange={setUseModules} disabled={!data.can_edit} testID="passrule-use-modules" />
          </Row>
          {useModules ? (
            <>
              <TextInput
                mode="outlined"
                keyboardType="number-pad"
                label={t('passrule.module_min')}
                value={min}
                onChangeText={(v) => setMin(v.replace(/\D/g, ''))}
                editable={data.can_edit}
                right={<TextInput.Affix text="%" />}
                error={!minOk}
                testID="passrule-min"
              />
              <HelperText type={minOk ? 'info' : 'error'}>{minOk ? t('passrule.module_min_hint') : t('passrule.range')}</HelperText>
            </>
          ) : null}
        </Card.Content>
      </Card>

      {markOk && minOk ? (
        <Card mode="contained" testID="passrule-summary">
          <Card.Content style={{ gap: 4 }}>
            <Text variant="labelLarge">{ruleText(t, { pass_mark: markN, module_min: useModules ? minN : null })}</Text>
            <Text variant="bodySmall">
              {useModules
                ? t('passrule.example_modules', { mark: markN, min: minN, min_minus: `${Math.max(0, minN - 10)} %` })
                : t('passrule.example_total', { mark: markN })}
            </Text>
          </Card.Content>
        </Card>
      ) : null}

      {data.plans_enabled && data.plans.length ? (
        <>
          <SectionTitle>{t('passrule.plans_title')}</SectionTitle>
          <HelperText type="info">{t('passrule.plans_hint')}</HelperText>
          {data.plans.map((p) => (
            <List.Item
              key={p.level_id}
              title={p.level}
              description={ruleText(t, { pass_mark: p.pass_mark, module_min: p.module_min_pct > 0 ? p.module_min_pct : null })}
              left={(lp) => <List.Icon {...lp} icon="clipboard-list-outline" />}
            />
          ))}
          {data.can_edit && differing.length ? (
            <Checkbox.Item
              label={t('passrule.apply_plans', { count: differing.length })}
              status={applyPlans ? 'checked' : 'unchecked'}
              onPress={() => setApplyPlans((x) => !x)}
              testID="passrule-apply-plans"
            />
          ) : null}
        </>
      ) : null}

      <HelperText type="info">{t('passrule.forward_only')}</HelperText>
      {data.can_edit ? (
        <Button
          mode="contained"
          icon="content-save"
          disabled={!markOk || !minOk || !changed || busy}
          loading={busy}
          testID="passrule-save"
          onPress={async () => {
            setBusy(true);
            setError(null);
            try {
              await setPassRule(centreId, markN, minN, applyPlans);
              setMsg(t('passrule.saved'));
              onSaved();
            } catch (e) {
              setError(errorText(t, e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t('common.save')}
        </Button>
      ) : (
        <HelperText type="info">{t('passrule.owner_only')}</HelperText>
      )}
      {msg ? (
        <HelperText type="info" testID="passrule-saved">
          {msg}
        </HelperText>
      ) : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </>
  );
}
