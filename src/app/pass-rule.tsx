import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Button, Card, Checkbox, HelperText, List, RadioButton, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import type { RetakeScope } from '@/api/centreExams';
import { centrePassRule, setGradingScale, setPassRule, type CentrePassRule } from '@/api/grades';
import { EXAM_FORMATS, formatModuleMax, type ExamFormat } from '@/api/teacher';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Screen, SectionTitle } from '@/components/ui';
import { ruleText } from '@/features/results/ruleText';
import { errorText } from '@/lib/errors';
import { useAsync } from '@/lib/useAsync';

/** Owner: when does a student pass a level (every module or the average), and what is repeated after a failed exam? */
export default function PassRuleScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const state = useAsync(() => centrePassRule(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="pass-rule-screen">
      <Stack.Screen options={{ headerShown: true, title: t('scale.menu') }} />
      <AsyncView state={state}>
        {(d) => (
          <>
            <ScaleEditor data={d} centreId={centreId!} onSaved={state.reload} />
            <Editor data={d} centreId={centreId!} onSaved={state.reload} />
          </>
        )}
      </AsyncView>
    </Screen>
  );
}

function Editor({ data, centreId, onSaved }: { data: CentrePassRule; centreId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const [mark, setMark] = useState(String(data.pass_mark));
  const [useModules, setUseModules] = useState(data.module_min_pct > 0);
  const [min, setMin] = useState(String(data.module_min_pct > 0 ? data.module_min_pct : 60));
  const [scope, setScope] = useState<RetakeScope>(data.retake_scope);
  const [retakes, setRetakes] = useState(String(data.max_retakes));
  const [applyPlans, setApplyPlans] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const markN = Number(mark);
  const minN = useModules ? Number(min) : 0;
  const markOk = Number.isInteger(markN) && markN >= 1 && markN <= 100;
  const minOk = !useModules || (Number.isInteger(minN) && minN >= 1 && minN <= 100);
  const retakesN = Number(retakes);
  const retakesOk = retakes !== '' && Number.isInteger(retakesN) && retakesN >= 0 && retakesN <= 10;
  const ruleChanged = markN !== data.pass_mark || minN !== data.module_min_pct;
  const changed = ruleChanged || scope !== data.retake_scope || retakesN !== data.max_retakes || applyPlans;
  const differing = data.plans.filter((p) => p.pass_mark !== markN || p.module_min_pct !== minN);

  return (
    <>
      <Text variant="bodyMedium">{t('passrule.intro')}</Text>
      <Card mode="outlined">
        <Card.Content style={{ gap: 8 }}>
          <RadioButton.Group value={useModules ? 'modules' : 'average'} onValueChange={(v) => data.can_edit && setUseModules(v === 'modules')}>
            {(['modules', 'average'] as const).map((v) => (
              <React.Fragment key={v}>
                <RadioButton.Item mode="android" position="leading" labelStyle={styles.radio} label={t(`passrule.mode_${v}`)} value={v} disabled={!data.can_edit} testID={`passrule-mode-${v}`} />
                <HelperText type="info">{t(`passrule.mode_${v}_hint`)}</HelperText>
              </React.Fragment>
            ))}
          </RadioButton.Group>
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

      <SectionTitle>{t('passrule.retake_title')}</SectionTitle>
      <Card mode="outlined">
        <Card.Content style={{ gap: 8 }}>
          <RadioButton.Group value={scope} onValueChange={(v) => data.can_edit && setScope(v as RetakeScope)}>
            {(['failed_modules', 'whole_exam'] as const).map((v) => (
              <React.Fragment key={v}>
                <RadioButton.Item mode="android" position="leading" labelStyle={styles.radio} label={t(`passrule.scope_${v}`)} value={v} disabled={!data.can_edit} testID={`passrule-scope-${v}`} />
                <HelperText type="info">{t(`exams.scope_hint.${v}`)}</HelperText>
              </React.Fragment>
            ))}
          </RadioButton.Group>
          <TextInput
            mode="outlined"
            keyboardType="number-pad"
            label={t('passrule.max_retakes')}
            value={retakes}
            onChangeText={(v) => setRetakes(v.replace(/\D/g, ''))}
            editable={data.can_edit}
            error={!retakesOk}
            testID="passrule-max-retakes"
          />
          <HelperText type={retakesOk ? 'info' : 'error'}>{t(retakesOk ? 'passrule.max_retakes_hint' : 'passrule.max_retakes_range')}</HelperText>
          <HelperText type="info">{t('passrule.certificate_hint')}</HelperText>
        </Card.Content>
      </Card>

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
          disabled={!markOk || !minOk || !retakesOk || !changed || busy}
          loading={busy}
          testID="passrule-save"
          onPress={async () => {
            setBusy(true);
            setError(null);
            try {
              await setPassRule(centreId, { passMark: markN, moduleMin: minN, retakeScope: scope, maxRetakes: retakesN }, applyPlans);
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

/** Owner / branch manager: points per module and exam format for new exams (forward only). */
function ScaleEditor({ data, centreId, onSaved }: { data: CentrePassRule; centreId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const [scale, setScale] = useState(String(data.grade_scale ?? 60));
  const [format, setFormat] = useState<ExamFormat>(data.exam_format ?? 'goethe');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const n = Number(scale);
  const ok = Number.isInteger(n) && n >= 1 && n <= 1000;
  const changed = n !== Number(data.grade_scale) || format !== data.exam_format;
  const telc = formatModuleMax('telc', n);
  return (
    <>
      <SectionTitle>{t('scale.title')}</SectionTitle>
      <Card mode="outlined" testID="scale-card">
        <Card.Content style={{ gap: 8 }}>
          <Text variant="bodySmall">{t('scale.intro')}</Text>
          <Text variant="labelMedium">{t('exams.format_label')}</Text>
          <SegmentedButtons
            value={format}
            onValueChange={(v) => setFormat(v as ExamFormat)}
            buttons={EXAM_FORMATS.map((v) => ({ value: v, label: t(`exams.format.${v}`), testID: `scale-format-${v}`, disabled: !data.can_edit }))}
          />
          {format === 'telc' ? (
            <HelperText type="info" testID="scale-telc">
              {t('scale.telc', { lesen: telc.lesen, horen: telc.horen, schreiben: telc.schreiben, sprechen: telc.sprechen })}
            </HelperText>
          ) : (
            <>
              <TextInput
                mode="outlined"
                keyboardType="number-pad"
                label={t('scale.points')}
                value={scale}
                onChangeText={(v) => setScale(v.replace(/\D/g, ''))}
                editable={data.can_edit}
                error={!ok}
                testID="scale-points"
              />
              <HelperText type={ok ? 'info' : 'error'}>{ok ? t('scale.points_hint', { n }) : t('scale.range')}</HelperText>
            </>
          )}
          <HelperText type="info">{t('scale.forward_only')}</HelperText>
          {data.can_edit ? (
            <Button
              mode="contained-tonal"
              icon="content-save"
              disabled={!ok || !changed || busy}
              loading={busy}
              testID="scale-save"
              onPress={async () => {
                setBusy(true);
                setError(null);
                try {
                  await setGradingScale(centreId, n, format);
                  setMsg(t('scale.saved'));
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
          ) : null}
          {msg ? <HelperText type="info" testID="scale-saved">{msg}</HelperText> : null}
          {error ? <HelperText type="error">{error}</HelperText> : null}
        </Card.Content>
      </Card>
      <SectionTitle>{t('passrule.title')}</SectionTitle>
    </>
  );
}

const styles = StyleSheet.create({
  radio: { textAlign: 'left', fontWeight: '700' },
});
